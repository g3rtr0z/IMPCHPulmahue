import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { motion, useScroll, useSpring } from 'framer-motion';
import { ArrowLeft, Calendar, User, Share2, Facebook, MessageCircle, Mail, Hash } from 'lucide-react';

export default function NewsDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [article, setArticle] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    const { scrollYProgress } = useScroll();
    const scaleX = useSpring(scrollYProgress, {
        stiffness: 100,
        damping: 30,
        restDelta: 0.001
    });

    useEffect(() => {
        let cancelled = false;

        async function fetchArticle() {
            try {
                const docRef = doc(db, 'noticias', id);
                const docSnap = await getDoc(docRef);

                if (!cancelled && docSnap.exists()) {
                    setArticle({ id: docSnap.id, ...docSnap.data() });
                    window.scrollTo(0, 0);
                }
            } catch (error) {
                console.error("Error fetching article:", error);
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        }

        fetchArticle();
        return () => {
            cancelled = true;
        };
    }, [id]);

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center pt-24">
                <div className="w-full max-w-3xl px-6">
                    <div className="animate-pulse space-y-8">
                        <div className="h-[400px] bg-slate-200 rounded-3xl w-full" />
                        <div className="space-y-4">
                            <div className="h-8 bg-slate-200 rounded w-3/4" />
                            <div className="h-4 bg-slate-200 rounded w-1/4" />
                        </div>
                        <div className="space-y-3">
                            <div className="h-4 bg-slate-200 rounded w-full" />
                            <div className="h-4 bg-slate-200 rounded w-full" />
                            <div className="h-4 bg-slate-200 rounded w-5/6" />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!article) {
        return (
            <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center pt-24 px-6 text-center">
                <div className="p-6 bg-white rounded-full shadow-soft mb-8">
                    <Hash className="w-12 h-12 text-slate-300" />
                </div>
                <h2 className="text-3xl font-serif font-bold text-slate-900 mb-4">Noticia no encontrada</h2>
                <p className="text-slate-500 mb-8 max-w-md">Lo sentimos, la noticia que buscas no existe o ha sido movida.</p>
                <button
                    onClick={() => navigate('/')}
                    className="bg-impch-primary text-white px-10 py-4 rounded-full font-bold uppercase tracking-widest text-[11px] hover:bg-impch-accent transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-1 active:scale-95"
                >
                    Volver al Inicio
                </button>
            </div>
        );
    }

    return (
        <article className="min-h-screen bg-slate-50 selection:bg-impch-accent/20 selection:text-impch-primary">
            {/* Reading Progress Bar */}
            <motion.div
                className="fixed top-[68px] lg:top-[76px] left-0 right-0 h-1 bg-[#2A5FA0] z-[110] origin-left"
                style={{ scaleX }}
            />

            {/* Header Hero Section */}
            <div className="relative pt-28 sm:pt-36 pb-28 sm:pb-32 min-h-[460px] flex items-end overflow-hidden bg-[#1B2A47]">
                <motion.img
                    initial={{ scale: 1.06 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 1.2, ease: "easeOut" }}
                    src={article.imagen}
                    alt={article.titulo}
                    className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F1A2E] via-[#1B2A47]/70 to-[#0F1A2E]/40" />

                <div className="relative z-10 w-full px-5 sm:px-8 lg:px-10">
                    <div className="max-w-[1280px] mx-auto flex justify-center">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.15 }}
                            className="w-full max-w-[1000px]"
                        >
                            <button
                                onClick={() => navigate('/')}
                                className="group flex items-center gap-2.5 text-white/85 hover:text-white mb-6 sm:mb-8 bg-white/10 backdrop-blur-md border border-white/20 px-4 py-2 rounded-xl font-semibold text-xs transition-all hover:bg-white/20"
                            >
                                <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                                Volver al inicio
                            </button>

                            <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-5">
                                <span className="flex items-center gap-2 bg-[#2A5FA0] text-white px-3.5 py-1.5 rounded-full text-xs font-semibold">
                                    <User className="w-3.5 h-3.5" />
                                    {article.autor}
                                </span>
                                <span className="flex items-center gap-2 text-white/90 text-xs font-medium bg-white/10 backdrop-blur-sm px-3.5 py-1.5 rounded-full">
                                    <Calendar className="w-3.5 h-3.5" />
                                    {article.fecha_display}
                                </span>
                            </div>

                            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-[1.15] tracking-tight">
                                {article.titulo}
                            </h1>
                        </motion.div>
                    </div>
                </div>
            </div>

            {/* Content Section en Estándar Flexbox */}
            <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 mb-20 flex justify-center">
                <motion.div
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2, duration: 0.5 }}
                    className="w-full max-w-[1000px] bg-white px-6 sm:px-12 py-10 sm:py-14 rounded-2xl shadow-lg -mt-16 relative z-10 border border-slate-200/80"
                >
                    <div className="max-w-3xl mx-auto">
                        <div className="max-w-none text-slate-700 leading-relaxed font-sans">
                            {article.resumen && (
                                <p className="text-lg sm:text-xl text-[#1B2A47] font-semibold mb-8 border-l-4 border-[#2A5FA0] pl-5 py-2 bg-[#F8FAFC] rounded-r-xl leading-relaxed">
                                    {article.resumen}
                                </p>
                            )}

                            <div className="space-y-6 text-base sm:text-lg text-slate-600 leading-relaxed">
                                {(article.contenido || '').split('\n\n').map((paragraph, index) => (
                                    <motion.p
                                        key={index}
                                        initial={{ opacity: 0, y: 8 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true, margin: "-40px" }}
                                        transition={{ delay: index * 0.04 }}
                                        className="text-slate-600"
                                    >
                                        {paragraph}
                                    </motion.p>
                                ))}
                            </div>
                        </div>

                        {/* Social & Sharing Footer */}
                        <div className="mt-14 pt-10 border-t border-slate-200/80 flex flex-col items-center gap-6 text-center">
                            <div className="space-y-3">
                                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Comparte esta noticia
                                </h3>
                                <div className="flex gap-3">
                                    <a
                                        href={`https://wa.me/?text=${encodeURIComponent(`${article.titulo} — ${window.location.href}`)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label="Compartir en WhatsApp"
                                        className="w-11 h-11 flex items-center justify-center rounded-xl bg-[#F1F5FA] text-[#1B2A47] hover:bg-[#1B2A47] hover:text-white transition-colors border border-[#2A5FA0]/15"
                                    >
                                        <MessageCircle className="w-4 h-4" />
                                    </a>
                                    <a
                                        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label="Compartir en Facebook"
                                        className="w-11 h-11 flex items-center justify-center rounded-xl bg-[#F1F5FA] text-[#1B2A47] hover:bg-[#1B2A47] hover:text-white transition-colors border border-[#2A5FA0]/15"
                                    >
                                        <Facebook className="w-4 h-4" />
                                    </a>
                                    <a
                                        href={`mailto:?subject=${encodeURIComponent(article.titulo)}&body=${encodeURIComponent(window.location.href)}`}
                                        aria-label="Compartir por correo"
                                        className="w-11 h-11 flex items-center justify-center rounded-xl bg-[#F1F5FA] text-[#1B2A47] hover:bg-[#1B2A47] hover:text-white transition-colors border border-[#2A5FA0]/15"
                                    >
                                        <Mail className="w-4 h-4" />
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (navigator.share) {
                                                navigator.share({ title: article.titulo, url: window.location.href }).catch(() => {});
                                            } else if (navigator.clipboard) {
                                                navigator.clipboard.writeText(window.location.href);
                                            }
                                        }}
                                        aria-label="Compartir enlace"
                                        className="w-11 h-11 flex items-center justify-center rounded-xl bg-[#F1F5FA] text-[#1B2A47] hover:bg-[#1B2A47] hover:text-white transition-colors border border-[#2A5FA0]/15"
                                    >
                                        <Share2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => navigate('/#noticias')}
                                className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#1B2A47] text-white rounded-xl text-sm font-semibold hover:bg-[#2A5FA0] transition-colors shadow-sm"
                            >
                                <ArrowLeft className="w-4 h-4" />
                                Ver todas las noticias
                            </button>
                        </div>
                    </div>
                </motion.div>
            </div>
        </article>
    );
}
