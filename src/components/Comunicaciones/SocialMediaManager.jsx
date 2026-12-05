import React, { useState, useEffect } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../../firebase";
import {
  CheckCircle2,
  Facebook,
  Instagram,
  Youtube,
  Link as LinkIcon,
  Edit2,
  ExternalLink,
  X,
} from "lucide-react";
import FormModal from "../shared/FormModal";

const EMPTY_LINKS = { facebook: "", instagram: "", youtube: "" };

export default function SocialMediaManager() {
  const [links, setLinks] = useState(EMPTY_LINKS);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formLinks, setFormLinks] = useState(EMPTY_LINKS);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [success, setSuccess] = useState("");

  const isDirty =
    showModal && JSON.stringify(formLinks) !== JSON.stringify(links);

  useEffect(() => {
    const fetchLinks = async () => {
      try {
        const docRef = doc(db, "config", "social");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setLinks({
            facebook: docSnap.data().facebook || "",
            instagram: docSnap.data().instagram || "",
            youtube: docSnap.data().youtube || "",
          });
        }
      } catch (err) {
        console.error("Error fetching social links:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchLinks();
  }, []);

  const openEditModal = () => {
    setFormLinks({ ...links });
    setModalError("");
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setModalError("");
    try {
      await setDoc(doc(db, "config", "social"), formLinks, { merge: true });
      setLinks({ ...formLinks });
      setShowModal(false);
      setSuccess("Enlaces de redes sociales actualizados correctamente.");
      setTimeout(() => setSuccess(""), 4000);
    } catch (err) {
      console.error("Error saving social links:", err);
      setModalError("No se pudieron guardar los enlaces. Intente nuevamente.");
    } finally {
      setSaving(false);
    }
  };

  const socialItems = [
    {
      key: "facebook",
      label: "Facebook",
      url: links.facebook,
      icon: <Facebook className="w-5 h-5 text-[#2A5FA0]" />,
    },
    {
      key: "instagram",
      label: "Instagram",
      url: links.instagram,
      icon: <Instagram className="w-5 h-5 text-[#2A5FA0]" />,
    },
    {
      key: "youtube",
      label: "YouTube",
      url: links.youtube,
      icon: <Youtube className="w-5 h-5 text-[#2A5FA0]" />,
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8 w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 border-b border-slate-100 pb-6">
        <div>
          <h2 className="text-2xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <LinkIcon className="w-6 h-6 text-primary" />
            Gestión de Redes Sociales
          </h2>
          <p className="text-slate-500 mt-1">
            Administra los enlaces oficiales visibles en la página web de la iglesia.
          </p>
        </div>

        <button
          type="button"
          onClick={openEditModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-sm font-semibold shadow-sm transition-colors shrink-0 self-start md:self-auto"
        >
          <Edit2 className="w-4 h-4" />
          <span>Editar Enlaces</span>
        </button>
      </div>

      {success && (
        <div className="mb-6 px-4 py-3 bg-[#F1F5FA] text-[#1B2A47] text-sm rounded-xl border border-[#2A5FA0]/25 flex items-center justify-between gap-2 font-medium">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#2A5FA0] shrink-0" />
            <span>{success}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccess("")}
            className="text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {socialItems.map((item) => (
            <div
              key={item.key}
              className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200/80 flex flex-col justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F1F5FA] border border-[#2A5FA0]/15 flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-[#1B2A47]">{item.label}</h3>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {item.url || "No configurado"}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200/70 flex items-center justify-between">
                {item.url ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2A5FA0] hover:text-[#1B2A47]"
                  >
                    <span>Abrir enlace</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="text-xs text-slate-400">Sin enlace asignado</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Popup para Editar Enlaces */}
      <FormModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSubmit={handleSave}
        title="Editar Redes Sociales"
        description="Actualice los enlaces oficiales que se muestran en el portal web."
        icon={<LinkIcon className="w-4 h-4 text-white" />}
        size="md"
        isDirty={isDirty}
        submitting={saving}
        error={modalError}
        submitLabel="Guardar enlaces"
      >
        <div>
          <label className="flex items-center gap-2 text-xs font-semibold mb-1.5 text-[#1B2A47]">
            <Facebook className="w-4 h-4 text-[#2A5FA0]" /> URL de Facebook
          </label>
          <input
            type="url"
            autoFocus
            value={formLinks.facebook}
            onChange={(e) => setFormLinks({ ...formLinks, facebook: e.target.value })}
            className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-[#2A5FA0] outline-none bg-[#F8FAFC] focus:bg-white transition-all"
            placeholder="https://facebook.com/..."
          />
        </div>

        <div>
          <label className="flex items-center gap-2 text-xs font-semibold mb-1.5 text-[#1B2A47]">
            <Instagram className="w-4 h-4 text-[#2A5FA0]" /> URL de Instagram
          </label>
          <input
            type="url"
            value={formLinks.instagram}
            onChange={(e) => setFormLinks({ ...formLinks, instagram: e.target.value })}
            className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-[#2A5FA0] outline-none bg-[#F8FAFC] focus:bg-white transition-all"
            placeholder="https://instagram.com/..."
          />
        </div>

        <div>
          <label className="flex items-center gap-2 text-xs font-semibold mb-1.5 text-[#1B2A47]">
            <Youtube className="w-4 h-4 text-[#2A5FA0]" /> URL de YouTube
          </label>
          <input
            type="url"
            value={formLinks.youtube}
            onChange={(e) => setFormLinks({ ...formLinks, youtube: e.target.value })}
            className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-[#2A5FA0] outline-none bg-[#F8FAFC] focus:bg-white transition-all"
            placeholder="https://youtube.com/..."
          />
        </div>
      </FormModal>
    </div>
  );
}
