import { Outlet } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";

export default function Layout() {
    return (
        <div className="flex min-h-screen flex-col bg-[#F0EAE4]">
            <a className="skip-link" href="#conteudo-principal">Pular para o conteúdo</a>
            <Header />
            <main id="conteudo-principal" tabIndex="-1" className="min-w-0 flex-1 p-3 sm:p-6"><Outlet /></main>
            <Footer />
        </div>
    );
}
