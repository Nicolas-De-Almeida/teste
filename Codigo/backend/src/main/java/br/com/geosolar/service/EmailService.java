package br.com.geosolar.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

@Service
public class EmailService {

    private final JavaMailSender mailSender;
    private final String remetente;

    public EmailService(JavaMailSender mailSender, @Value("${app.mail.from}") String remetente) {
        this.mailSender = mailSender;
        this.remetente = remetente;
    }

    // E-mail simples, só texto
    public void enviar(String para, String assunto, String texto) {
        SimpleMailMessage mensagem = new SimpleMailMessage();
        mensagem.setFrom(remetente);
        mensagem.setTo(para);
        mensagem.setSubject(assunto);
        mensagem.setText(texto);
        mailSender.send(mensagem);
    }

    // E-mail com a identidade visual do GeoSolar: logo, título, texto e um botão
    public void enviarComBotao(String para, String assunto, String nome, String titulo,
                               String mensagem, String textoBotao, String link, String aviso) {
        try {
            MimeMessage mime = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mime, true, "UTF-8");
            helper.setFrom(remetente);
            helper.setTo(para);
            helper.setSubject(assunto);

            // Dois formatos no mesmo e-mail: texto puro (reserva) e HTML (o tematico)
            String textoPuro = "Olá, " + nome + "!\n\n" + mensagem + "\n\n"
                    + textoBotao + ": " + link + "\n\n" + aviso;
            helper.setText(textoPuro, montarHtml(nome, titulo, mensagem, textoBotao, link, aviso));

            // A logo vai embutida no e-mail e é chamada no HTML por src="cid:logo"
            // (precisa ser chamada DEPOIS do setText)
            helper.addInline("logo", new ClassPathResource("email/logo.png"));

            mailSender.send(mime);
        } catch (MessagingException e) {
            throw new RuntimeException("Falha ao montar o e-mail: " + e.getMessage());
        }
    }

    // E-mail usa tabelas e estilos escritos direto nas tags porque muitos programas de e-mail (Gmail, Outlook) ignoram CSS de arquivo e layouts modernos.
    private String montarHtml(String nome, String titulo, String mensagem,
                              String textoBotao, String link, String aviso) {
        String modelo = """
                <!DOCTYPE html>
                <html lang="pt-BR">
                <body style="margin:0;padding:0;background-color:#FFF8E6;font-family:Arial,Helvetica,sans-serif;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFF8E6;padding:32px 16px;">
                    <tr><td align="center">
                      <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;width:100%;background-color:#FFFFFF;border-radius:16px;border-top:6px solid #F5BD41;">
                        <tr><td align="center" style="padding:32px 32px 8px 32px;">
                          <img src="cid:logo" alt="GeoSolar" width="72" height="72" style="display:block;border:0;">
                        </td></tr>
                        <tr><td align="center" style="padding:8px 32px 0 32px;">
                          <h1 style="margin:0;font-size:22px;color:#123C37;">{{TITULO}}</h1>
                        </td></tr>
                        <tr><td style="padding:16px 32px 0 32px;font-size:15px;line-height:1.5;color:#3f3f46;">
                          <p style="margin:0 0 12px 0;">Olá, {{NOME}}!</p>
                          <p style="margin:0;">{{MENSAGEM}}</p>
                        </td></tr>
                        <tr><td align="center" style="padding:24px 32px;">
                          <a href="{{LINK}}" style="display:inline-block;background-color:#123C37;color:#FFFFFF;text-decoration:none;font-size:15px;font-weight:bold;padding:14px 28px;border-radius:8px;">{{BOTAO}}</a>
                        </td></tr>
                        <tr><td style="padding:0 32px 8px 32px;font-size:12px;line-height:1.5;color:#71717a;">
                          Se o botão não funcionar, copie e cole este endereço no navegador:<br>
                          <a href="{{LINK}}" style="color:#3F7A3C;word-break:break-all;">{{LINK}}</a>
                        </td></tr>
                        <tr><td style="padding:16px 32px 32px 32px;font-size:12px;line-height:1.5;color:#71717a;">{{AVISO}}</td></tr>
                      </table>
                      <p style="margin:16px 0 0 0;font-size:12px;color:#71717a;">GeoSolar</p>
                    </td></tr>
                  </table>
                </body>
                </html>
                """;

        return modelo
                .replace("{{TITULO}}", HtmlUtils.htmlEscape(titulo))
                .replace("{{NOME}}", HtmlUtils.htmlEscape(nome == null ? "" : nome))
                .replace("{{MENSAGEM}}", HtmlUtils.htmlEscape(mensagem))
                .replace("{{BOTAO}}", HtmlUtils.htmlEscape(textoBotao))
                .replace("{{LINK}}", HtmlUtils.htmlEscape(link))
                .replace("{{AVISO}}", HtmlUtils.htmlEscape(aviso));
    }
}