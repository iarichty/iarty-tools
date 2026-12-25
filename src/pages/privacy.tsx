import { Link } from 'react-router-dom';
import { FiArrowLeft, FiShield } from 'react-icons/fi';
import HelmetContainer from '@/components/HelmetContainer';

const EFFECTIVE_DATE = '20 Desember 2026';

const SECTIONS = [
    {
        title: '1. Pengendali & Prinsip 100% Client-Side',
        body: 'IARTY Tools (tools.iarty.biz.id) dioperasikan oleh PT IARTY TEKNOLOGI DIGITAL (Bekasi, Jawa Barat, Indonesia). Seluruh analisis file ekspor media sosial dan utilitas developer dijalankan 100% lokal di browser Anda — kami tidak memiliki backend server untuk menyimpan atau mengirim file ekspor Anda.',
    },
    {
        title: '2. Penyimpanan Browser & Tanpa Pelacak',
        body: 'Kami tidak menggunakan Google Analytics, iklan pihak ketiga, atau cookie pelacakan. Penyimpanan lokal hanya digunakan untuk preferensi antarmuka (tema, bahasa) di localStorage, sessionStorage untuk pemulihan error pemuatan halaman, serta cache service worker (PWA) agar aplikasi dapat dimuat cepat.',
    },
    {
        title: '3. Data Ekspor Pihak Ketiga',
        body: 'File JSON/ZIP yang Anda unggah untuk dianalisis dapat berisi nama pengguna atau tautan profil publik milik orang lain. Anda bertanggung jawab penuh menjaga kerahasiaan data tersebut dan hanya menggunakannya sesuai ketentuan platform terkait.',
    },
    {
        title: '4. Kontak',
        body: 'Untuk pertanyaan terkait privasi (sesuai UU PDP No. 27/2022), hubungi business@iarty.biz.id atau WhatsApp +62 816-1726-2908.',
    },
];

export default function PrivacyPage() {
    return (
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
            <HelmetContainer
                title="Kebijakan Privasi | IARTY Tools"
                description="Kebijakan Privasi IARTY Tools: pemrosesan 100% lokal di browser tanpa pelacak atau penyimpanan server."
                path="/privacy"
            />
            <div className="mb-8 flex items-center justify-between gap-4">
                <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-[var(--mut)] hover:text-[var(--blue)]">
                    <FiArrowLeft className="h-4 w-4" />
                    Kembali
                </Link>
                <Link to="/terms" className="text-sm font-semibold text-[var(--blue)] hover:underline">
                    Syarat &amp; Ketentuan
                </Link>
            </div>
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-6 sm:p-10 space-y-6">
                <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-[var(--blue)]">
                        <FiShield className="h-5 w-5" />
                    </span>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--fg)]">Kebijakan Privasi</h1>
                        <p className="text-xs text-[var(--mut)]">
                            PT IARTY TEKNOLOGI DIGITAL · Terakhir diperbarui: {EFFECTIVE_DATE}
                        </p>
                    </div>
                </div>
                <div className="space-y-5">
                    {SECTIONS.map((s) => (
                        <section key={s.title} className="space-y-1.5 border-t border-[var(--line)] pt-5 first:border-t-0 first:pt-0">
                            <h2 className="text-base font-semibold text-[var(--fg)]">{s.title}</h2>
                            <p className="text-sm leading-relaxed text-[var(--mut)]">{s.body}</p>
                        </section>
                    ))}
                </div>
            </div>
        </div>
    );
}
