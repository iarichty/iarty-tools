import { Link } from 'react-router-dom';
import { FiArrowLeft, FiFileText } from 'react-icons/fi';
import HelmetContainer from '@/components/HelmetContainer';

const EFFECTIVE_DATE = '20 Desember 2026';

const SECTIONS = [
    {
        title: '1. Penerimaan Ketentuan',
        body: 'Dengan menggunakan IARTY Tools (tools.iarty.biz.id) yang dioperasikan oleh PT IARTY TEKNOLOGI DIGITAL, Anda menyetujui Syarat & Ketentuan ini.',
    },
    {
        title: '2. Penafian Non-Afiliasi Merek Dagang',
        body: 'IARTY Tools bersifat independen dan TIDAK berafiliasi dengan, didukung oleh, atau disponsori oleh Meta Platforms, Inc. (Instagram, Threads), ByteDance Ltd. / TikTok Inc. (TikTok), maupun X Corp. (X/Twitter). Seluruh merek dagang adalah milik masing-masing pemiliknya.',
    },
    {
        title: '3. Utilitas Developer & Kriptografi ("As-Is")',
        body: 'Seluruh alat bantu (termasuk generator kata sandi, enkripsi AES, QR, URL, dan SEO) disediakan sebagaimana adanya ("as-is") tanpa jaminan apa pun. Verifikasi secara mandiri sebelum menggunakan hasil untuk sistem produksi atau keamanan kritis.',
    },
    {
        title: '4. Tanggung Jawab Data Ekspor',
        body: 'Pengguna bertanggung jawab penuh atas legalitas sumber file dan penggunaan hasil ekspor (CSV/JSON/ZIP) dari aplikasi ini.',
    },
    {
        title: '5. Hukum yang Berlaku & Kontak',
        body: 'Ketentuan ini tunduk pada hukum Republik Indonesia (Pengadilan Negeri Bekasi). Pertanyaan dapat dikirim ke business@iarty.biz.id.',
    },
];

export default function TermsPage() {
    return (
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
            <HelmetContainer
                title="Syarat & Ketentuan | IARTY Tools"
                description="Syarat dan Ketentuan IARTY Tools, termasuk penafian non-afiliasi Meta, TikTok, dan X serta ketentuan utilitas client-side."
                path="/terms"
            />
            <div className="mb-8 flex items-center justify-between gap-4">
                <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-[var(--mut)] hover:text-[var(--blue)]">
                    <FiArrowLeft className="h-4 w-4" />
                    Kembali
                </Link>
                <Link to="/privacy" className="text-sm font-semibold text-[var(--blue)] hover:underline">
                    Kebijakan Privasi
                </Link>
            </div>
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-6 sm:p-10 space-y-6">
                <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-[var(--blue)]">
                        <FiFileText className="h-5 w-5" />
                    </span>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--fg)]">Syarat &amp; Ketentuan</h1>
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
