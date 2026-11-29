package br.com.geosolar.service;

import br.com.geosolar.model.DadosProfissional;
import br.com.geosolar.model.Usuario;
import br.com.geosolar.repository.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.task.TaskExecutor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Service
public class UsuarioService {

    private static final Logger log = LoggerFactory.getLogger(UsuarioService.class);
    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;
    private final EmailService emailService;
    private final ArquivoService arquivoService;
    private final MongoTemplate mongo;
    private final String frontendUrl;
    private final TaskExecutor cadastroEmailExecutor;

    public UsuarioService(UsuarioRepository usuarioRepository,
                          PasswordEncoder passwordEncoder,
                          TokenService tokenService,
                          EmailService emailService,
                          ArquivoService arquivoService,
                          MongoTemplate mongo,
                          @Value("${app.frontend-url}") String frontendUrl,
                          @Qualifier("cadastroEmailExecutor") TaskExecutor cadastroEmailExecutor) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
        this.emailService = emailService;
        this.arquivoService = arquivoService;
        this.mongo = mongo;
        this.frontendUrl = frontendUrl.endsWith("/") ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl;
        this.cadastroEmailExecutor = cadastroEmailExecutor;
    }

    public Usuario cadastrar(Usuario usuario) {
        // O cadastro público só aceita estes dois tipos (admin só é criado direto no banco)
        String tipo = usuario.getTipoUsuario();
        if (!"CONSUMIDOR".equals(tipo) && !"PROFISSIONAL".equals(tipo)) {
            throw new RuntimeException("Tipo de usuário inválido.");
        }

        if (usuario.getEmail() != null && !usuario.getEmail().isEmpty()) {
            if (usuarioRepository.findByEmail(usuario.getEmail()).isPresent()) {
                throw new RuntimeException("E-mail já cadastrado!");
            }
        }

        // O backend define estes campos, mesmo que o site tente enviá-los
        usuario.setEmailVerificado(false);
        usuario.setPrivacidade(new Usuario.Privacidade(false, false, false, false));

        DadosProfissional profissional = usuario.getProfissional();
        if (profissional != null) {
            profissional.setStatusAprovacao("PENDENTE");
            profissional.setMotivoRejeicao(null);

            String cpfCnpj = profissional.getCpfCnpj();
            if (cpfCnpj != null && !cpfCnpj.isEmpty()
                    && usuarioRepository.findByProfissionalCpfCnpj(cpfCnpj).isPresent()) {
                throw new RuntimeException("CPF/CNPJ já cadastrado!");
            }
        }

        String senha = usuario.getSenhaHash();
        if (senha == null || senha.length() < 8) {
            throw new RuntimeException("A senha precisa ter pelo menos 8 caracteres.");
        }
        usuario.setSenhaHash(passwordEncoder.encode(senha));

        Usuario salvo = usuarioRepository.save(usuario);
        agendarEmailConfirmacao(salvo);
        return salvo;
    }

    public Usuario autenticarConsumidor(String email, String senha) {
        Usuario usuario = usuarioRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Consumidor não encontrado."));
        if (!senhaConfere(senha, usuario)) {
            throw new RuntimeException("Senha incorreta.");
        }
        return usuario;
    }

    public Usuario autenticarProfissional(String cpfCnpj, String senha) {
        Usuario usuario = usuarioRepository.findByProfissionalCpfCnpj(cpfCnpj)
                .orElseThrow(() -> new RuntimeException("Profissional/Empresa não encontrado."));
        if (!senhaConfere(senha, usuario)) {
            throw new RuntimeException("Senha incorreta.");
        }
        return usuario;
    }

    private boolean senhaConfere(String senhaDigitada, Usuario usuario) {
        return senhaDigitada != null
                && usuario.getSenhaHash() != null
                && passwordEncoder.matches(senhaDigitada, usuario.getSenhaHash());
    }

    public Usuario buscarPorId(String id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Usuário não encontrado."));
    }

    public Usuario atualizar(String id, Usuario dadosNovos) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Usuário não encontrado."));

        Update campos = new Update().set("nome", dadosNovos.getNome()).set("cidadeUf", dadosNovos.getCidadeUf());
        usuario.setNome(dadosNovos.getNome());
        usuario.setCidadeUf(dadosNovos.getCidadeUf());
        if (dadosNovos.getPrivacidade() != null) {
            usuario.setPrivacidade(dadosNovos.getPrivacidade());
            campos.set("privacidade", usuario.getPrivacidade());
        }
        if (dadosNovos.getBio() != null) {
            if (dadosNovos.getBio().length() > 500) throw new IllegalArgumentException("A apresentação deve ter até 500 caracteres.");
            usuario.setBio(dadosNovos.getBio().strip());
            campos.set("bio", usuario.getBio());
        }
        if (dadosNovos.getTelefone() != null) {
            usuario.setTelefone(dadosNovos.getTelefone().strip());
            campos.set("telefone", usuario.getTelefone());
        }
        String emailAntes = usuario.getEmail();
        atualizarEmail(usuario, dadosNovos.getEmail());
        if (!Objects.equals(emailAntes, usuario.getEmail())) {
            campos.set("email", usuario.getEmail()).set("emailVerificado", false);
        }

        if ("PROFISSIONAL".equalsIgnoreCase(usuario.getTipoUsuario()) && dadosNovos.getProfissional() != null) {
            if (usuario.getProfissional() == null) {
                DadosProfissional novo = dadosNovos.getProfissional();
                novo.setStatusAprovacao("PENDENTE");
                novo.setMotivoRejeicao(null);
                usuario.setProfissional(novo);
                campos.set("profissional", novo);
            } else {
                DadosProfissional profAtual = usuario.getProfissional();
                DadosProfissional profNovo = dadosNovos.getProfissional();

                // CPF/CNPJ e status_aprovacao não mudam por aqui
                profAtual.setNomePublico(profNovo.getNomePublico());
                profAtual.setTelefone(profNovo.getTelefone());
                profAtual.setEmailContato(profNovo.getEmailContato());
                profAtual.setRegioes(profNovo.getRegioes());
                profAtual.setServicos(profNovo.getServicos());
                profAtual.setDescricao(profNovo.getDescricao());
                campos.set("profissional.nomePublico", profAtual.getNomePublico())
                    .set("profissional.telefone", profAtual.getTelefone())
                    .set("profissional.emailContato", profAtual.getEmailContato())
                    .set("profissional.regioes", profAtual.getRegioes())
                    .set("profissional.servicos", profAtual.getServicos())
                    .set("profissional.descricao", profAtual.getDescricao());

                if (profNovo.getLocalizacao() != null) {
                    profAtual.setLocalizacao(profNovo.getLocalizacao());
                    campos.set("profissional.localizacao", profAtual.getLocalizacao());
                }

                // O site ainda não envia fotos: só troca se vierem fotos novas
                if (profNovo.getFotoPerfilUrl() != null) {
                    profAtual.setFotoPerfilUrl(profNovo.getFotoPerfilUrl());
                    campos.set("profissional.fotoPerfilUrl", profAtual.getFotoPerfilUrl());
                }
                if (profNovo.getImagensServicos() != null && !profNovo.getImagensServicos().isEmpty()) {
                    profAtual.setImagensServicos(profNovo.getImagensServicos());
                    campos.set("profissional.imagensServicos", profAtual.getImagensServicos());
                }
            }
        }
        Usuario salvo = atualizarCampos(id, campos);
        // Se o e-mail mudou, ele volta a ficar "não confirmado"
        if (!Objects.equals(emailAntes, salvo.getEmail())) {
            enviarEmailConfirmacao(salvo);
        }
        return salvo;
    }

    private void agendarEmailConfirmacao(Usuario usuario) {
        if (usuario.getEmail() == null || usuario.getEmail().isBlank()) {
            return;
        }
        try {
            String codigo = tokenService.criar(usuario.getId(), TokenService.CONFIRMAR_EMAIL, 24);
            String email = usuario.getEmail();
            String nome = usuario.getNome();
            cadastroEmailExecutor.execute(() -> {
                try {
                    enviarEmailConfirmacao(email, nome, codigo);
                } catch (RuntimeException erro) {
                    log.warn("Falha ao enviar e-mail de confirmação do cadastro: {}", erro.getClass().getSimpleName());
                }
            });
        } catch (RuntimeException erro) {
            log.warn("Cadastro concluído, mas não foi possível preparar o e-mail de confirmação: {}",
                erro.getClass().getSimpleName());
        }
    }

    public void enviarEmailConfirmacao(Usuario usuario) {
        if (usuario.getEmail() == null || usuario.getEmail().isBlank()) {
            return;
        }
        // Se o envio falhar, o cadastro não pode falhar junto: só registra o erro.
        // A pessoa pode pedir o reenvio depois.
        try {
            String codigo = tokenService.criar(usuario.getId(), TokenService.CONFIRMAR_EMAIL, 24);
            enviarEmailConfirmacao(usuario.getEmail(), usuario.getNome(), codigo);
        } catch (Exception e) {
            System.err.println(">>> [EMAIL] Falha ao enviar confirmação: " + e.getMessage());
        }
    }

    private void enviarEmailConfirmacao(String email, String nome, String codigo) {
        String link = frontendUrl + "/confirmar-email?token=" + codigo;
        emailService.enviarComBotao(
                email,
                "Confirme seu e-mail - GeoSolar",
                nome,
                "Confirme seu e-mail",
                "Falta só um passo para ativar a sua conta. Clique no botão abaixo para confirmar o seu e-mail. O link vale por 24 horas.",
                "Confirmar e-mail",
                link,
                "Se você não criou uma conta no GeoSolar, ignore esta mensagem.");
    }

    public void confirmarEmail(String codigo) {
        String usuarioId = tokenService.consumir(codigo, TokenService.CONFIRMAR_EMAIL);
        atualizarCampos(usuarioId, new Update().set("emailVerificado", true));
    }

    public void reenviarConfirmacao(String usuarioId) {
        Usuario usuario = buscarPorId(usuarioId);
        if (usuario.isEmailVerificado()) {
            throw new RuntimeException("E-mail já confirmado.");
        }
        enviarEmailConfirmacao(usuario);
    }

    // A pessoa pede o link. Nunca revela se a conta existe.
    public void solicitarRecuperacaoSenha(String modo, String identificador) {
        if (identificador == null || identificador.isBlank()) {
            return;
        }

        Optional<Usuario> encontrado;
        if ("EMPRESA".equals(modo)) {
            // O site pode mandar com máscara (123.456...). No banco fica só número.
            String cpfCnpj = identificador.replaceAll("\\D", "");
            encontrado = usuarioRepository.findByProfissionalCpfCnpj(cpfCnpj);
        } else {
            encontrado = usuarioRepository.findByEmail(identificador.trim().toLowerCase());
        }

        if (encontrado.isEmpty()) {
            return;
        }
        Usuario usuario = encontrado.get();
        if (usuario.getEmail() == null || usuario.getEmail().isBlank()) {
            return;
        }

        try {
            String codigo = tokenService.criar(usuario.getId(), TokenService.REDEFINIR_SENHA, 1);
            String link = frontendUrl + "/redefinir-senha?token=" + codigo;
            emailService.enviarComBotao(
                    usuario.getEmail(),
                    "Redefinir senha - GeoSolar",
                    usuario.getNome(),
                    "Redefinir senha",
                    "Recebemos um pedido para criar uma nova senha na sua conta. Clique no botão abaixo para escolher a nova senha. O link vale por 1 hora.",
                    "Criar nova senha",
                    link,
                    "Se não foi você, ignore esta mensagem: a sua senha continua a mesma.");
        } catch (Exception e) {
            System.err.println(">>> [EMAIL] Falha ao enviar recuperação de senha: " + e.getMessage());
        }
    }

    // A pessoa chega pelo link do e-mail e define a senha nova
    public void redefinirSenha(String codigo, String novaSenha) {
        // Valida a senha ANTES de gastar o token
        if (novaSenha == null || novaSenha.length() < 8) {
            throw new RuntimeException("A senha precisa ter pelo menos 8 caracteres.");
        }

        String usuarioId = tokenService.consumir(codigo, TokenService.REDEFINIR_SENHA);
        atualizarCampos(usuarioId, new Update().set("senhaHash", passwordEncoder.encode(novaSenha)));
    }

    private static final int MAX_FOTOS_SERVICOS = 10;

    // Cadastro com fotos: confere TUDO antes de criar a conta, para não criar a conta e depois falhar nas fotos
    public Usuario cadastrar(Usuario usuario, MultipartFile fotoPerfil, List<MultipartFile> imagensServicos) {
        validarFotos(fotoPerfil, imagensServicos, 0);
        Usuario salvo = cadastrar(usuario);
        return aplicarFotos(salvo, fotoPerfil, imagensServicos);
    }

    // Edição: adiciona fotos de serviços e/ou troca a foto de perfil
    public Usuario atualizarFotos(String id, MultipartFile fotoPerfil, List<MultipartFile> imagensServicos) {
        Usuario usuario = buscarPorId(id);
        if (usuario.getProfissional() == null) {
            throw new RuntimeException("Só profissionais podem enviar fotos.");
        }
        List<String> atuais = usuario.getProfissional().getImagensServicos();
        validarFotos(fotoPerfil, imagensServicos, atuais == null ? 0 : atuais.size());
        return aplicarFotos(usuario, fotoPerfil, imagensServicos);
    }

    private void validarFotos(MultipartFile fotoPerfil, List<MultipartFile> imagensServicos, int jaExistentes) {
        if (temArquivo(fotoPerfil)) {
            arquivoService.validar(fotoPerfil);
        }
        int novas = 0;
        if (imagensServicos != null) {
            for (MultipartFile arquivo : imagensServicos) {
                if (temArquivo(arquivo)) {
                    arquivoService.validar(arquivo);
                    novas++;
                }
            }
        }
        if (jaExistentes + novas > MAX_FOTOS_SERVICOS) {
            throw new RuntimeException("Fotos de serviços: no máximo " + MAX_FOTOS_SERVICOS + " fotos.");
        }
    }

    private Usuario aplicarFotos(Usuario usuario, MultipartFile fotoPerfil, List<MultipartFile> imagensServicos) {
        DadosProfissional profissional = usuario.getProfissional();
        if (profissional == null) {
            return usuario; // consumidor não tem fotos
        }

        boolean mudou = false;
        if (temArquivo(fotoPerfil)) {
            profissional.setFotoPerfilUrl(arquivoService.salvar(fotoPerfil));
            mudou = true;
        }

        List<String> lista = profissional.getImagensServicos() == null
                ? new ArrayList<>()
                : new ArrayList<>(profissional.getImagensServicos());
        if (imagensServicos != null) {
            for (MultipartFile arquivo : imagensServicos) {
                if (temArquivo(arquivo)) {
                    lista.add(arquivoService.salvar(arquivo));
                    mudou = true;
                }
            }
        }

        if (!mudou) {
            return usuario;
        }
        profissional.setImagensServicos(lista);
        return atualizarCampos(usuario.getId(), new Update()
            .set("profissional.fotoPerfilUrl", profissional.getFotoPerfilUrl())
            .set("profissional.imagensServicos", profissional.getImagensServicos()));
    }

    private Usuario atualizarCampos(String id, Update campos) {
        Usuario atualizado = mongo.findAndModify(Query.query(Criteria.where("id").is(id)), campos,
            FindAndModifyOptions.options().returnNew(true), Usuario.class);
        if (atualizado == null) throw new IllegalStateException("Usuário não encontrado.");
        return atualizado;
    }

    private boolean temArquivo(MultipartFile arquivo) {
        return arquivo != null && !arquivo.isEmpty();
    }

    public void excluir(String id) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Usuário não encontrado."));
        if ("ADMIN".equalsIgnoreCase(usuario.getTipoUsuario())) {
            throw new RuntimeException("A conta de administrador não pode ser excluída.");
        }
        usuarioRepository.deleteById(id);
    }

    // Troca o e-mail da conta: não pode ser de outra conta e precisa ser confirmado de novo
    private void atualizarEmail(Usuario usuario, String novoEmail) {
        if (novoEmail == null || novoEmail.isBlank()) {
            return;
        }

        String email = novoEmail.trim().toLowerCase();
        if (email.equals(usuario.getEmail())) {
            return;
        }

        Optional<Usuario> existente = usuarioRepository.findByEmail(email);
        if (existente.isPresent() && !existente.get().getId().equals(usuario.getId())) {
            throw new RuntimeException("E-mail já cadastrado!");
        }

        usuario.setEmail(email);
        usuario.setEmailVerificado(false);
    }
}