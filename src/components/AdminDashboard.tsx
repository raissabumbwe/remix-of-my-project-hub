import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft, Plus, Edit, Trash2, Tv, Radio, FileText,
  BarChart3, Users, Eye, LogOut, Loader2, Save, X, Camera, Image, Video, Play,
  TrendingUp, Activity, Globe, Clock, Heart, MessageCircle, Zap, Shield,
  BookOpen, MapPin, Compass
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";
import { toast } from "sonner";
import RichTextEditor from "@/components/RichTextEditor";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import loginLogo from "@/assets/logo-infoslight-transparent.png.asset.json";
import LiveStandbySettings from "@/components/LiveStandbySettings";

type AdminTab = "stats" | "articles" | "tv" | "radio" | "live" | "users" | "library" | "explorer" | "rdc";

const stripHtml = (h: string) => (h ?? "").replace(/<[^>]*>/g, "").trim();

interface AdminDashboardProps {
  onBack: () => void;
}

const AdminDashboard = ({ onBack }: AdminDashboardProps) => {
  const { signOut, user } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>("stats");

  const handleLogout = async () => {
    await signOut();
    onBack();
  };

  const tabs = [
    { id: "stats" as const, label: "Stats", icon: BarChart3 },
    { id: "articles" as const, label: "Articles", icon: FileText },
    { id: "users" as const, label: "Abonnés", icon: Users },
    { id: "live" as const, label: "Live", icon: Play },
    { id: "tv" as const, label: "TV", icon: Tv },
    { id: "radio" as const, label: "Radio", icon: Radio },
    { id: "library" as const, label: "Bibliothèque", icon: BookOpen },
    { id: "explorer" as const, label: "Explorer", icon: Compass },
    { id: "rdc" as const, label: "RDC Info", icon: Globe },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 bg-background flex flex-col"
    >
      {/* Fine gray band at the top: title + section icons */}
      <div className="relative bg-[hsl(var(--auth-surface))] rounded-b-3xl shadow-lg z-20 overflow-hidden">
        <div className="flex items-center justify-between px-3 h-10">
          <button
            onClick={onBack}
            className="p-1.5 rounded-full bg-primary-foreground/10 backdrop-blur-sm active:scale-95 transition-transform"
          >
            <ChevronLeft className="w-4 h-4 text-primary-foreground" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={loginLogo.url}
              alt="Infoslight.cd"
              className="h-5 w-auto object-contain drop-shadow-sm"
            />
            <span className="text-[11px] font-bold text-primary-foreground tracking-tight truncate">
              Tableau de bord
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="p-1.5 rounded-full bg-primary-foreground/10 backdrop-blur-sm active:scale-95 transition-transform"
          >
            <LogOut className="w-4 h-4 text-primary-foreground" />
          </button>
        </div>

        {/* Icons row */}
        <div className="relative border-t border-primary-foreground/10">
          <div className="flex overflow-x-auto hide-scrollbar px-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-w-[52px] flex-shrink-0 flex flex-col items-center gap-0.5 py-1.5 px-1 text-[8px] font-semibold transition-all relative ${
                    isActive
                      ? "text-primary-foreground"
                      : "text-primary-foreground/55 hover:text-primary-foreground/80"
                  }`}
                >
                  <div className={`p-1 rounded-lg transition-all ${isActive ? "bg-primary-foreground/15" : ""}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="truncate max-w-[58px]">{tab.label}</span>
                  {isActive && (
                    <motion.div
                      layoutId="admin-tab-indicator"
                      className="absolute bottom-0 left-3 right-3 h-0.5 bg-primary-foreground rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </div>
          {/* Scroll hint gradient + arrow */}
          <div className="absolute right-0 top-0 bottom-0 w-7 bg-gradient-to-l from-[hsl(var(--auth-surface))] to-transparent pointer-events-none flex items-center justify-end pr-1 sm:hidden">
            <motion.div
              animate={{ x: [0, 4, 0] }}
              transition={{ repeat: Infinity, duration: 1.2, ease: "easeInOut" }}
            >
              <ChevronLeft className="w-4 h-4 text-primary-foreground/70 rotate-180" />
            </motion.div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto pt-4 pb-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === "stats" && <StatsPanel />}
            {activeTab === "articles" && <ArticlesPanel />}
            {activeTab === "users" && <UsersPanel />}
            {activeTab === "live" && <LivePanel />}
            {activeTab === "tv" && <TVPanel />}
            {activeTab === "radio" && <RadioPanel />}
            {activeTab === "library" && <LibraryPanel />}
            {activeTab === "explorer" && <ExplorerPanel />}
            {activeTab === "rdc" && <RdcInfoPanel />}
          </motion.div>
        </AnimatePresence>
      </div>

    </motion.div>
  );
};

/* ===== Stats Panel ===== */
const StatsPanel = () => {
  const [counts, setCounts] = useState({ articles: 0, tv: 0, radio: 0, users: 0, onlineUsers: 0, likes: 0, comments: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCounts = async () => {
      setLoading(true);
      const [a, t, r, u, l, c] = await Promise.all([
        supabase.from("articles").select("id", { count: "exact", head: true }),
        supabase.from("tv_channels").select("id", { count: "exact", head: true }),
        supabase.from("radio_stations").select("id", { count: "exact", head: true }),
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("article_likes").select("id", { count: "exact", head: true }),
        supabase.from("article_comments").select("id", { count: "exact", head: true }),
      ]);
      const { data: onlineData } = await supabase.from("profiles").select("id", { count: "exact", head: true }).eq("is_online", true);
      setCounts({
        articles: a.count ?? 0,
        tv: t.count ?? 0,
        radio: r.count ?? 0,
        users: u.count ?? 0,
        onlineUsers: onlineData?.length ?? 0,
        likes: l.count ?? 0,
        comments: c.count ?? 0,
      });
      setLoading(false);
    };
    fetchCounts();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const mainStats = [
    {
      label: "Abonnés",
      value: counts.users,
      icon: Users,
      gradient: "from-[hsl(214,80%,42%)] to-[hsl(214,75%,55%)]",
      iconBg: "bg-primary-foreground/20",
    },
    {
      label: "Articles",
      value: counts.articles,
      icon: FileText,
      gradient: "from-[hsl(36,95%,45%)] to-[hsl(36,95%,58%)]",
      iconBg: "bg-primary-foreground/20",
    },
  ];

  const detailStats = [
    { label: "Chaînes TV", value: counts.tv, icon: Tv, color: "text-primary", bg: "bg-primary/10" },
    { label: "Stations FM", value: counts.radio, icon: Radio, color: "text-accent", bg: "bg-accent/10" },
    { label: "J'aime", value: counts.likes, icon: Heart, color: "text-destructive", bg: "bg-destructive/10" },
    { label: "Commentaires", value: counts.comments, icon: MessageCircle, color: "text-[hsl(var(--brand-blue-light))]", bg: "bg-primary/10" },
  ];

  return (
    <div className="px-4 space-y-4">
      {/* Big gradient stat cards */}
      <div className="grid grid-cols-2 gap-3">
        {mainStats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className={`bg-gradient-to-br ${stat.gradient} rounded-2xl p-4 text-primary-foreground relative overflow-hidden`}
            >
              <div className="absolute -right-3 -bottom-3 opacity-10">
                <Icon className="w-20 h-20" />
              </div>
              <div className={`w-10 h-10 rounded-xl ${stat.iconBg} flex items-center justify-center mb-3`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-3xl font-extrabold">{stat.value}</p>
              <p className="text-xs font-medium opacity-80">{stat.label}</p>
            </div>
          );
        })}
      </div>

      {/* Detail grid */}
      <div className="grid grid-cols-2 gap-3">
        {detailStats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="border-border/50 shadow-sm">
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center flex-shrink-0`}>
                  <Icon className={`w-5 h-5 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-xl font-bold text-foreground">{stat.value}</p>
                  <p className="text-[10px] text-muted-foreground font-medium">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Activity summary card */}
      <Card className="border-border/50 shadow-sm">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" />
            Résumé d'activité
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 space-y-3">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-muted-foreground">Articles publiés</span>
              <span className="font-semibold text-foreground">{counts.articles}</span>
            </div>
            <Progress value={Math.min(counts.articles * 10, 100)} className="h-2" />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-muted-foreground">Engagement (likes)</span>
              <span className="font-semibold text-foreground">{counts.likes}</span>
            </div>
            <Progress value={Math.min(counts.likes * 5, 100)} className="h-2" />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-muted-foreground">Commentaires</span>
              <span className="font-semibold text-foreground">{counts.comments}</span>
            </div>
            <Progress value={Math.min(counts.comments * 5, 100)} className="h-2" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

/* ===== Users Panel ===== */
const UsersPanel = () => {
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfiles = async () => {
      setLoading(true);
      const { data } = await supabase.from("profiles").select("*").order("is_online", { ascending: false });
      setProfiles(data ?? []);
      setLoading(false);
    };
    fetchProfiles();

    const channel = supabase
      .channel("profiles-online")
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => {
        fetchProfiles();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const onlineCount = profiles.filter((p) => p.is_online).length;
  const offlineCount = profiles.length - onlineCount;

  return (
    <div className="px-4 space-y-4">
      {/* Stats cards */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="border-border/50 shadow-sm">
          <CardContent className="p-3 text-center">
            <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-2">
              <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
            </div>
            <p className="text-xl font-bold text-foreground">{onlineCount}</p>
            <p className="text-[10px] text-muted-foreground">En ligne</p>
          </CardContent>
        </Card>
        <Card className="border-border/50 shadow-sm">
          <CardContent className="p-3 text-center">
            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center mx-auto mb-2">
              <div className="w-3 h-3 rounded-full bg-muted-foreground/40" />
            </div>
            <p className="text-xl font-bold text-foreground">{offlineCount}</p>
            <p className="text-[10px] text-muted-foreground">Hors ligne</p>
          </CardContent>
        </Card>
        <Card className="border-border/50 shadow-sm">
          <CardContent className="p-3 text-center">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-2">
              <Users className="w-4 h-4 text-primary" />
            </div>
            <p className="text-xl font-bold text-foreground">{profiles.length}</p>
            <p className="text-[10px] text-muted-foreground">Total</p>
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-2">
          {profiles.map((p) => (
            <Card key={p.id} className="border-border/50 shadow-sm overflow-hidden">
              <CardContent className="p-3 flex items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-[hsl(var(--brand-blue-light))] flex items-center justify-center text-primary-foreground text-sm font-bold">
                    {(p.full_name || "U")[0].toUpperCase()}
                  </div>
                  <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-card ${p.is_online ? "bg-green-500" : "bg-muted-foreground/30"}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">
                    {p.full_name || "Utilisateur"}
                  </p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {p.is_online ? "En ligne maintenant" : `Vu le ${new Date(p.last_seen_at).toLocaleDateString("fr-FR")}`}
                  </p>
                </div>
                <div className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${p.is_online ? "bg-green-500/10 text-green-600" : "bg-muted text-muted-foreground"}`}>
                  {p.is_online ? "Actif" : "Inactif"}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

/* ===== Articles Panel ===== */
const ArticlesPanel = () => {
  const [articles, setArticles] = useState<Tables<"articles">[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Tables<"articles"> | null>(null);
  const [creating, setCreating] = useState(false);

  const fetchArticles = async () => {
    setLoading(true);
    const { data } = await supabase.from("articles").select("*").order("created_at", { ascending: false });
    setArticles(data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchArticles(); }, []);

  const deleteArticle = async (id: string) => {
    await supabase.from("articles").delete().eq("id", id);
    toast.success("Article supprimé");
    fetchArticles();
  };

  if (editing) {
    return (
      <ArticleForm
        article={editing}
        onSave={() => { setEditing(null); fetchArticles(); }}
        onCancel={() => setEditing(null)}
      />
    );
  }

  if (creating) {
    return (
      <ArticleForm
        onSave={() => { setCreating(false); fetchArticles(); }}
        onCancel={() => setCreating(false)}
      />
    );
  }

  return (
    <div className="px-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground">Articles</h2>
          <p className="text-xs text-muted-foreground">{articles.length} article{articles.length > 1 ? "s" : ""}</p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-primary to-[hsl(var(--brand-blue-light))] text-primary-foreground text-xs font-bold rounded-xl shadow-md hover:shadow-lg transition-shadow"
        >
          <Plus className="w-4 h-4" /> Nouveau
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : articles.length === 0 ? (
        <Card className="border-dashed border-2 border-border">
          <CardContent className="py-12 text-center">
            <FileText className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Aucun article</p>
            <p className="text-xs text-muted-foreground/60 mt-1">Créez votre premier article</p>
          </CardContent>
        </Card>
      ) : (
        articles.map((article) => {
          const articleIsVideo = article.image_url ? /\.(mp4|webm|mov|avi|mkv|3gp)$/i.test(article.image_url) : false;
          return (
            <Card key={article.id} className="border-border/50 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
              <CardContent className="p-0">
                <div className="flex items-stretch">
                  {article.image_url && (
                    <div className="w-20 flex-shrink-0 relative bg-secondary">
                      {articleIsVideo ? (
                        <>
                          <video src={article.image_url} preload="metadata" muted className="w-full h-full object-cover" />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
                            <Play className="w-6 h-6 text-white fill-white drop-shadow-md" />
                          </div>
                        </>
                      ) : (
                        <img src={article.image_url} alt="" className="w-full h-full object-cover" />
                      )}
                    </div>
                  )}
                  <div className="flex-1 p-3 flex items-center gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground line-clamp-1">{stripHtml(article.title)}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                          {article.category}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${article.published ? "bg-green-500/10 text-green-600" : "bg-muted text-muted-foreground"}`}>
                          {article.published ? "✓ Publié" : "Brouillon"}
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-1">
                        {new Date(article.created_at).toLocaleDateString("fr-FR")} · {article.author}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <button onClick={() => setEditing(article)} className="p-2 hover:bg-primary/10 rounded-xl transition-colors">
                        <Edit className="w-4 h-4 text-primary" />
                      </button>
                      <button onClick={() => deleteArticle(article.id)} className="p-2 hover:bg-destructive/10 rounded-xl transition-colors">
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
};

/* ===== Article Form ===== */
const ArticleForm = ({
  article,
  onSave,
  onCancel,
}: {
  article?: Tables<"articles">;
  onSave: () => void;
  onCancel: () => void;
}) => {
  const [form, setForm] = useState({
    title: article?.title ?? "",
    summary: article?.summary ?? "",
    content: article?.content ?? "",
    category: article?.category ?? "Politique",
    author: article?.author ?? "",
    image_url: article?.image_url ?? "",
    published: article?.published ?? false,
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [mediaPreview, setMediaPreview] = useState<string | null>(article?.image_url ?? null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const categories = ["Politique", "Économie", "Sport", "Société", "Éducation", "Développement", "Écologie", "Diplomatie"];

  const uploadFile = async (file: File) => {
    setUploading(true);
    const ext = file.name.split(".").pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const filePath = `articles/${fileName}`;

    const { error } = await supabase.storage.from("article-media").upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    });

    if (error) {
      console.error("Upload error:", error);
      toast.error("Erreur lors de l'envoi du fichier");
      setUploading(false);
      return;
    }

    const { data: urlData } = supabase.storage.from("article-media").getPublicUrl(filePath);
    const publicUrl = urlData.publicUrl;

    setForm((prev) => ({ ...prev, image_url: publicUrl }));
    setMediaPreview(publicUrl);
    setUploading(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
  };

  const isVideo = (url: string) => /\.(mp4|webm|mov|avi)$/i.test(url);

  const handleSave = async () => {
    const stripHtml = (h: string) => h.replace(/<[^>]*>/g, "").trim();
    if (!stripHtml(form.title) || !stripHtml(form.summary) || !form.author) {
      toast.error("Veuillez remplir le titre, le résumé et l'auteur");
      return;
    }
    setSaving(true);
    try {
      if (article) {
        const { error } = await supabase.from("articles").update(form).eq("id", article.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("articles").insert(form as TablesInsert<"articles">);
        if (error) throw error;
      }
      toast.success(article ? "Article modifié !" : "Article publié !");
      
      if (form.published && (!article || !article.published)) {
        try {
          await supabase.functions.invoke("send-push-notification", {
            body: {
              title: `📰 ${stripHtml(form.title)}`,
              body: stripHtml(form.summary),
            },
          });
          toast.success("Notification push envoyée !");
        } catch (e) {
          console.error("Push notification error:", e);
        }
      }
      
      onSave();
    } catch (err: any) {
      console.error("Save error:", err);
      toast.error("Erreur : " + (err.message || "Erreur inconnue"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-4 pb-8 space-y-5">
      {/* Form header */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <h2 className="text-lg font-bold text-foreground">
            {article ? "Modifier l'article" : "Nouvel article"}
          </h2>
          <p className="text-xs text-muted-foreground">Remplissez les informations ci-dessous</p>
        </div>
        <button onClick={onCancel} className="p-2 rounded-xl hover:bg-secondary transition-colors">
          <X className="w-5 h-5 text-muted-foreground" />
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <label className="text-xs font-semibold text-foreground mb-2 block uppercase tracking-wide">Titre</label>
          <div className="rounded-xl border border-border overflow-hidden">
            <RichTextEditor content={form.title} onChange={(v) => setForm({ ...form, title: v })} />
          </div>
          <p className="text-[10px] text-muted-foreground mt-1">Astuce : choisissez la police, la taille et la couleur du titre.</p>
        </div>
        <div>
          <label className="text-xs font-semibold text-foreground mb-2 block uppercase tracking-wide">Résumé</label>
          <div className="rounded-xl border border-border overflow-hidden">
            <RichTextEditor content={form.summary} onChange={(v) => setForm({ ...form, summary: v })} />
          </div>
          <p className="text-[10px] text-muted-foreground mt-1">Le résumé aussi peut être mis en forme (police, taille, couleur).</p>
        </div>
        
        <div>
          <label className="text-xs font-semibold text-foreground mb-2 block uppercase tracking-wide">Contenu</label>
          <div className="rounded-xl border border-border overflow-hidden">
            <RichTextEditor content={form.content} onChange={(v) => setForm({ ...form, content: v })} />
          </div>
        </div>

        <ModernInput label="Auteur" value={form.author} onChange={(v) => setForm({ ...form, author: v })} placeholder="Nom de l'auteur" />

        {/* Media Upload Section */}
        <div>
          <label className="text-xs font-semibold text-foreground mb-2 block uppercase tracking-wide">Image / Vidéo</label>
          
          {mediaPreview && (
            <div className="relative mb-3 rounded-2xl overflow-hidden bg-secondary border border-border">
              {isVideo(mediaPreview) ? (
                <video src={mediaPreview} controls className="w-full max-h-48 object-cover" />
              ) : (
                <img src={mediaPreview} alt="Aperçu" className="w-full max-h-48 object-cover" />
              )}
              <button
                onClick={() => { setMediaPreview(null); setForm({ ...form, image_url: "" }); }}
                className="absolute top-2 right-2 w-8 h-8 bg-background/80 backdrop-blur rounded-full flex items-center justify-center shadow-md"
              >
                <X className="w-4 h-4 text-foreground" />
              </button>
            </div>
          )}

          {uploading && (
            <div className="flex items-center gap-2 py-6 justify-center text-sm text-muted-foreground bg-secondary rounded-2xl border border-border">
              <Loader2 className="w-5 h-5 animate-spin text-primary" /> Envoi en cours...
            </div>
          )}

          {!mediaPreview && !uploading && (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex-1 flex flex-col items-center justify-center gap-2 h-24 bg-card rounded-2xl border-2 border-dashed border-border hover:border-primary hover:bg-primary/5 transition-all group"
              >
                <div className="w-10 h-10 rounded-xl bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center transition-colors">
                  <Camera className="w-5 h-5 text-primary" />
                </div>
                <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">Caméra</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 flex flex-col items-center justify-center gap-2 h-24 bg-card rounded-2xl border-2 border-dashed border-border hover:border-accent hover:bg-accent/5 transition-all group"
              >
                <div className="w-10 h-10 rounded-xl bg-accent/10 group-hover:bg-accent/20 flex items-center justify-center transition-colors">
                  <Image className="w-5 h-5 text-accent" />
                </div>
                <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">Galerie</span>
              </button>
            </div>
          )}

          <input ref={cameraInputRef} type="file" accept="image/*,video/*" capture="environment" className="hidden" onChange={handleFileChange} />
          <input ref={fileInputRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleFileChange} />
        </div>

        <div>
          <label className="text-xs font-semibold text-foreground mb-2 block uppercase tracking-wide">Catégorie</label>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setForm({ ...form, category: c })}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  form.category === c
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "bg-secondary text-muted-foreground hover:bg-secondary/80"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Publish toggle */}
        <Card className="border-border/50 shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${form.published ? "bg-green-500/10" : "bg-muted"}`}>
                <Globe className={`w-5 h-5 ${form.published ? "text-green-600" : "text-muted-foreground"}`} />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Publier</p>
                <p className="text-xs text-muted-foreground">Rendre visible aux abonnés</p>
              </div>
            </div>
            <Switch checked={form.published} onCheckedChange={(v) => setForm({ ...form, published: v })} />
          </CardContent>
        </Card>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full h-12 bg-gradient-to-r from-primary to-[hsl(var(--brand-blue-light))] text-primary-foreground font-bold text-sm rounded-2xl flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg hover:shadow-xl transition-shadow"
        >
          {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
          {article ? "Enregistrer les modifications" : "Publier l'article"}
        </button>
      </div>
    </div>
  );
};

/* ===== Live Panel ===== */
const LivePanel = () => {
  const [streams, setStreams] = useState<{ id: string; title: string; facebook_url: string; is_active: boolean }[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editStream, setEditStream] = useState<any>(null);

  const fetchStreams = async () => {
    setLoading(true);
    const { data } = await supabase.from("live_streams").select("*").order("created_at", { ascending: false });
    setStreams((data as any[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchStreams(); }, []);

  const deleteStream = async (id: string) => {
    await supabase.from("live_streams").delete().eq("id", id);
    toast.success("Live supprimé");
    fetchStreams();
  };

  const toggleActive = async (id: string, current: boolean) => {
    await supabase.from("live_streams").update({ is_active: !current }).eq("id", id);
    toast.success(!current ? "Live activé" : "Live désactivé");
    fetchStreams();
  };

  if (showForm || editStream) {
    return (
      <LiveStreamForm
        stream={editStream}
        onSave={() => { setShowForm(false); setEditStream(null); fetchStreams(); }}
        onCancel={() => { setShowForm(false); setEditStream(null); }}
      />
    );
  }

  return (
    <div className="px-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground">Live</h2>
          <p className="text-xs text-muted-foreground">{streams.length} live{streams.length > 1 ? "s" : ""} configuré{streams.length > 1 ? "s" : ""}</p>
        </div>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-destructive to-[hsl(0,70%,50%)] text-primary-foreground text-xs font-bold rounded-xl shadow-md">
          <Plus className="w-4 h-4" /> Nouveau Live
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : streams.length === 0 ? (
        <Card className="border-dashed border-2 border-border">
          <CardContent className="py-12 text-center">
            <Play className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Aucun live configuré</p>
          </CardContent>
        </Card>
      ) : (
        streams.map((s) => (
          <Card key={s.id} className={`border-border/50 shadow-sm overflow-hidden ${s.is_active ? "ring-2 ring-destructive/30" : ""}`}>
            <CardContent className="p-0">
              <div className="flex items-center gap-3 p-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${s.is_active ? "bg-destructive/10" : "bg-muted"}`}>
                  <Play className={`w-6 h-6 ${s.is_active ? "text-destructive" : "text-muted-foreground"}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground line-clamp-1">{s.title}</p>
                  <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{s.facebook_url}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.is_active ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"}`}>
                      {s.is_active ? "🔴 En direct" : "Inactif"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex border-t border-border">
                <button onClick={() => toggleActive(s.id, s.is_active)} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium hover:bg-secondary transition-colors text-muted-foreground">
                  <Eye className="w-3.5 h-3.5" /> {s.is_active ? "Désactiver" : "Activer"}
                </button>
                <div className="w-px bg-border" />
                <button onClick={() => setEditStream(s)} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium hover:bg-secondary transition-colors text-primary">
                  <Edit className="w-3.5 h-3.5" /> Modifier
                </button>
                <div className="w-px bg-border" />
                <button onClick={() => deleteStream(s.id)} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium hover:bg-destructive/5 transition-colors text-destructive">
                  <Trash2 className="w-3.5 h-3.5" /> Supprimer
                </button>
              </div>
            </CardContent>
          </Card>
        ))
      )}
      <LiveStandbySettings />
    </div>
  );
};

/* ===== Live Stream Form ===== */
const LiveStreamForm = ({
  stream,
  onSave,
  onCancel,
}: {
  stream?: any;
  onSave: () => void;
  onCancel: () => void;
}) => {
  const [title, setTitle] = useState(stream?.title ?? "");
  const [facebookUrl, setFacebookUrl] = useState(stream?.facebook_url ?? "");
  const [isActive, setIsActive] = useState(stream?.is_active ?? true);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title || !facebookUrl) {
      toast.error("Veuillez remplir le titre et le lien Facebook");
      return;
    }
    setSaving(true);
    try {
      const payload = { title, facebook_url: facebookUrl, is_active: isActive };
      if (stream) {
        const { error } = await supabase.from("live_streams").update(payload).eq("id", stream.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("live_streams").insert(payload);
        if (error) throw error;
      }
      toast.success(stream ? "Live modifié !" : "Live ajouté !");
      onSave();
    } catch (err: any) {
      toast.error("Erreur : " + (err.message || "Erreur inconnue"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-4 pb-8 space-y-5">
      <div className="flex items-center justify-between pt-1">
        <div>
          <h2 className="text-lg font-bold text-foreground">
            {stream ? "Modifier le live" : "Nouveau live"}
          </h2>
          <p className="text-xs text-muted-foreground">Configuration du flux Facebook Live</p>
        </div>
        <button onClick={onCancel} className="p-2 rounded-xl hover:bg-secondary"><X className="w-5 h-5 text-muted-foreground" /></button>
      </div>
      <ModernInput label="Titre du live" value={title} onChange={setTitle} placeholder="Ex: Émission du soir" />
      <ModernInput label="Lien Facebook Live" value={facebookUrl} onChange={setFacebookUrl} placeholder="https://www.facebook.com/..." />
      
      <Card className="border-border/50 shadow-sm">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isActive ? "bg-destructive/10" : "bg-muted"}`}>
              <Zap className={`w-5 h-5 ${isActive ? "text-destructive" : "text-muted-foreground"}`} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Activer le live</p>
              <p className="text-xs text-muted-foreground">Diffuser en direct</p>
            </div>
          </div>
          <Switch checked={isActive} onCheckedChange={setIsActive} />
        </CardContent>
      </Card>

      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full h-12 bg-gradient-to-r from-destructive to-[hsl(0,70%,50%)] text-primary-foreground font-bold text-sm rounded-2xl flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg"
      >
        {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
        Enregistrer
      </button>
    </div>
  );
};

/* ===== TV Panel ===== */
const TVPanel = () => {
  const [channels, setChannels] = useState<Tables<"tv_channels">[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<Tables<"tv_channels"> | null>(null);

  const fetch = async () => {
    setLoading(true);
    const { data } = await supabase.from("tv_channels").select("*").order("created_at", { ascending: false });
    setChannels(data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetch(); }, []);

  const deleteItem = async (id: string) => {
    await supabase.from("tv_channels").delete().eq("id", id);
    toast.success("Chaîne supprimée");
    fetch();
  };

  if (showForm || editItem) {
    return (
      <MediaForm
        type="tv"
        item={editItem}
        onSave={() => { setShowForm(false); setEditItem(null); fetch(); }}
        onCancel={() => { setShowForm(false); setEditItem(null); }}
      />
    );
  }

  return (
    <div className="px-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground">Chaînes TV</h2>
          <p className="text-xs text-muted-foreground">{channels.length} chaîne{channels.length > 1 ? "s" : ""}</p>
        </div>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-primary to-[hsl(var(--brand-blue-light))] text-primary-foreground text-xs font-bold rounded-xl shadow-md">
          <Plus className="w-4 h-4" /> Ajouter
        </button>
      </div>
      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : channels.length === 0 ? (
        <Card className="border-dashed border-2 border-border">
          <CardContent className="py-12 text-center">
            <Tv className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Aucune chaîne TV</p>
          </CardContent>
        </Card>
      ) : (
        channels.map((ch) => (
          <Card key={ch.id} className="border-border/50 shadow-sm overflow-hidden">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${ch.is_live ? "bg-primary/10" : "bg-muted"}`}>
                <Tv className={`w-6 h-6 ${ch.is_live ? "text-primary" : "text-muted-foreground"}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">{ch.name}</p>
                <span className={`text-[10px] font-bold ${ch.is_live ? "text-green-600" : "text-muted-foreground"}`}>
                  {ch.is_live ? "🔴 En direct" : "Hors ligne"}
                </span>
              </div>
              <button onClick={() => setEditItem(ch)} className="p-2 hover:bg-primary/10 rounded-xl">
                <Edit className="w-4 h-4 text-primary" />
              </button>
              <button onClick={() => deleteItem(ch.id)} className="p-2 hover:bg-destructive/10 rounded-xl">
                <Trash2 className="w-4 h-4 text-destructive" />
              </button>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
};

/* ===== Radio Panel ===== */
const RadioPanel = () => {
  const [stations, setStations] = useState<Tables<"radio_stations">[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<Tables<"radio_stations"> | null>(null);

  const fetchData = async () => {
    setLoading(true);
    const { data } = await supabase.from("radio_stations").select("*").order("created_at", { ascending: false });
    setStations(data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const deleteItem = async (id: string) => {
    await supabase.from("radio_stations").delete().eq("id", id);
    toast.success("Station supprimée");
    fetchData();
  };

  if (showForm || editItem) {
    return (
      <MediaForm
        type="radio"
        item={editItem}
        onSave={() => { setShowForm(false); setEditItem(null); fetchData(); }}
        onCancel={() => { setShowForm(false); setEditItem(null); }}
      />
    );
  }

  return (
    <div className="px-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground">Stations FM</h2>
          <p className="text-xs text-muted-foreground">{stations.length} station{stations.length > 1 ? "s" : ""}</p>
        </div>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-accent to-[hsl(36,95%,58%)] text-primary-foreground text-xs font-bold rounded-xl shadow-md">
          <Plus className="w-4 h-4" /> Ajouter
        </button>
      </div>
      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : stations.length === 0 ? (
        <Card className="border-dashed border-2 border-border">
          <CardContent className="py-12 text-center">
            <Radio className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Aucune station FM</p>
          </CardContent>
        </Card>
      ) : (
        stations.map((st) => (
          <Card key={st.id} className="border-border/50 shadow-sm overflow-hidden">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${st.is_live ? "bg-accent/10" : "bg-muted"}`}>
                <Radio className={`w-6 h-6 ${st.is_live ? "text-accent" : "text-muted-foreground"}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">{st.name}</p>
                <p className="text-xs text-muted-foreground">
                  {st.is_live ? "🔴 En direct" : "Hors ligne"}
                  {st.current_show && ` — ${st.current_show}`}
                </p>
              </div>
              <button onClick={() => setEditItem(st)} className="p-2 hover:bg-accent/10 rounded-xl">
                <Edit className="w-4 h-4 text-accent" />
              </button>
              <button onClick={() => deleteItem(st.id)} className="p-2 hover:bg-destructive/10 rounded-xl">
                <Trash2 className="w-4 h-4 text-destructive" />
              </button>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
};

/* ===== Media Form (TV/Radio) ===== */
const MediaForm = ({
  type,
  item,
  onSave,
  onCancel,
}: {
  type: "tv" | "radio";
  item?: Tables<"tv_channels"> | Tables<"radio_stations"> | null;
  onSave: () => void;
  onCancel: () => void;
}) => {
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [streamUrl, setStreamUrl] = useState(item?.stream_url ?? "");
  const [isLive, setIsLive] = useState(item?.is_live ?? false);
  const [saving, setSaving] = useState(false);

  const isTV = type === "tv";

  const handleSave = async () => {
    setSaving(true);
    const table = isTV ? "tv_channels" : "radio_stations";
    const payload = { name, description, stream_url: streamUrl, is_live: isLive };

    if (item) {
      await supabase.from(table).update(payload).eq("id", item.id);
    } else {
      await supabase.from(table).insert(payload);
    }
    toast.success(item ? "Modifié avec succès !" : "Ajouté avec succès !");
    setSaving(false);
    onSave();
  };

  return (
    <div className="px-4 pb-8 space-y-5">
      <div className="flex items-center justify-between pt-1">
        <div>
          <h2 className="text-lg font-bold text-foreground">
            {item ? "Modifier" : "Ajouter"} {isTV ? "chaîne TV" : "station FM"}
          </h2>
          <p className="text-xs text-muted-foreground">Configurez les détails {isTV ? "de la chaîne" : "de la station"}</p>
        </div>
        <button onClick={onCancel} className="p-2 rounded-xl hover:bg-secondary"><X className="w-5 h-5 text-muted-foreground" /></button>
      </div>
      <ModernInput label="Nom" value={name} onChange={setName} placeholder={`Nom ${isTV ? "de la chaîne" : "de la station"}`} />
      <ModernInput label="Description" value={description} onChange={setDescription} multiline placeholder="Description courte" />
      <ModernInput label="URL du flux" value={streamUrl} onChange={setStreamUrl} placeholder="https://..." />
      
      <Card className="border-border/50 shadow-sm">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isLive ? (isTV ? "bg-primary/10" : "bg-accent/10") : "bg-muted"}`}>
              {isTV ? <Tv className={`w-5 h-5 ${isLive ? "text-primary" : "text-muted-foreground"}`} /> : <Radio className={`w-5 h-5 ${isLive ? "text-accent" : "text-muted-foreground"}`} />}
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">En direct</p>
              <p className="text-xs text-muted-foreground">Marquer comme diffusant en direct</p>
            </div>
          </div>
          <Switch checked={isLive} onCheckedChange={setIsLive} />
        </CardContent>
      </Card>

      <button
        onClick={handleSave}
        disabled={saving || !name}
        className={`w-full h-12 bg-gradient-to-r ${isTV ? "from-primary to-[hsl(var(--brand-blue-light))]" : "from-accent to-[hsl(36,95%,58%)]"} text-primary-foreground font-bold text-sm rounded-2xl flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg`}
      >
        {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
        Enregistrer
      </button>
    </div>
  );
};

/* ===== Library Panel ===== */
const LibraryPanel = () => {
  const [books, setBooks] = useState<Tables<"books">[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<Tables<"books"> | null>(null);

  const fetchBooks = async () => {
    setLoading(true);
    const { data } = await supabase.from("books").select("*").order("created_at", { ascending: false });
    setBooks(data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchBooks(); }, []);

  const deleteBook = async (id: string) => {
    await supabase.from("books").delete().eq("id", id);
    toast.success("Livre supprimé");
    fetchBooks();
  };

  if (showForm || editItem) {
    return <BookForm book={editItem} onSave={() => { setShowForm(false); setEditItem(null); fetchBooks(); }} onCancel={() => { setShowForm(false); setEditItem(null); }} />;
  }

  return (
    <div className="px-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground">Bibliothèque</h2>
          <p className="text-xs text-muted-foreground">{books.length} livre{books.length > 1 ? "s" : ""}</p>
        </div>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-primary to-[hsl(var(--brand-blue-light))] text-primary-foreground text-xs font-bold rounded-xl shadow-md">
          <Plus className="w-4 h-4" /> Ajouter
        </button>
      </div>
      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : books.length === 0 ? (
        <Card className="border-dashed border-2 border-border">
          <CardContent className="py-12 text-center">
            <BookOpen className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Aucun livre</p>
          </CardContent>
        </Card>
      ) : (
        books.map((book) => (
          <Card key={book.id} className="border-border/50 shadow-sm overflow-hidden">
            <CardContent className="p-0">
              <div className="flex items-center gap-3 p-4">
                {book.cover_url ? (
                  <img src={book.cover_url} alt="" className="w-12 h-16 rounded-lg object-cover flex-shrink-0" />
                ) : (
                  <div className="w-12 h-16 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center text-2xl flex-shrink-0">📘</div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground line-clamp-1">{book.title}</p>
                  <p className="text-xs text-muted-foreground">{book.author} · {book.price}</p>
                  <span className={`text-[10px] font-bold ${book.published ? "text-green-600" : "text-muted-foreground"}`}>
                    {book.published ? "✓ Publié" : "Brouillon"}
                  </span>
                </div>
                <button onClick={() => setEditItem(book)} className="p-2 hover:bg-primary/10 rounded-xl">
                  <Edit className="w-4 h-4 text-primary" />
                </button>
                <button onClick={() => deleteBook(book.id)} className="p-2 hover:bg-destructive/10 rounded-xl">
                  <Trash2 className="w-4 h-4 text-destructive" />
                </button>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
};

/* ===== Book Form ===== */
const BookForm = ({ book, onSave, onCancel }: { book?: Tables<"books"> | null; onSave: () => void; onCancel: () => void }) => {
  const [form, setForm] = useState({
    title: book?.title ?? "",
    author: book?.author ?? "",
    description: book?.description ?? "",
    price: book?.price ?? "0$",
    category: book?.category ?? "Général",
    rating: book?.rating?.toString() ?? "0",
    cover_url: book?.cover_url ?? "",
    file_url: book?.file_url ?? "",
    published: book?.published ?? false,
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const bookCategories = ["Histoire", "Politique", "Économie", "Culture", "Général"];

  const uploadFile = async (file: File, folder: string) => {
    setUploading(true);
    const ext = file.name.split(".").pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const filePath = `${folder}/${fileName}`;
    const { error } = await supabase.storage.from("article-media").upload(filePath, file, { cacheControl: "3600", upsert: false });
    if (error) { toast.error("Erreur lors de l'envoi"); setUploading(false); return ""; }
    const { data: urlData } = supabase.storage.from("article-media").getPublicUrl(filePath);
    setUploading(false);
    return urlData.publicUrl;
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = await uploadFile(file, "book-covers");
      if (url) setForm((f) => ({ ...f, cover_url: url }));
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = await uploadFile(file, "book-files");
      if (url) setForm((f) => ({ ...f, file_url: url }));
    }
  };

  const handleSave = async () => {
    if (!form.title || !form.author) { toast.error("Titre et auteur requis"); return; }
    setSaving(true);
    try {
      const payload = { ...form, rating: parseFloat(form.rating) || 0 };
      if (book) {
        const { error } = await supabase.from("books").update(payload).eq("id", book.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("books").insert(payload);
        if (error) throw error;
      }
      toast.success(book ? "Livre modifié !" : "Livre ajouté !");
      onSave();
    } catch (err: any) {
      toast.error("Erreur : " + (err.message || "Erreur inconnue"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-4 pb-8 space-y-5">
      <div className="flex items-center justify-between pt-1">
        <div>
          <h2 className="text-lg font-bold text-foreground">{book ? "Modifier le livre" : "Nouveau livre"}</h2>
          <p className="text-xs text-muted-foreground">Remplissez les informations</p>
        </div>
        <button onClick={onCancel} className="p-2 rounded-xl hover:bg-secondary"><X className="w-5 h-5 text-muted-foreground" /></button>
      </div>

      {/* Cover - prominent position */}
      <div>
        <label className="text-xs font-semibold text-foreground mb-2 block uppercase tracking-wide">Couverture du livre</label>
        {form.cover_url ? (
          <div className="relative mb-2">
            <img src={form.cover_url} alt="Couverture" className="w-full max-h-56 object-cover rounded-2xl border border-border" />
            <button onClick={() => setForm({ ...form, cover_url: "" })} className="absolute top-2 right-2 w-8 h-8 bg-background/80 backdrop-blur rounded-full flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button onClick={() => coverInputRef.current?.click()} className="w-full h-32 bg-card rounded-2xl border-2 border-dashed border-border hover:border-primary flex flex-col items-center justify-center gap-2 transition-all">
            {uploading ? <Loader2 className="w-6 h-6 animate-spin text-primary" /> : <Camera className="w-6 h-6 text-muted-foreground" />}
            <span className="text-xs text-muted-foreground">{uploading ? "Envoi..." : "Ajouter une couverture"}</span>
          </button>
        )}
        <input ref={coverInputRef} type="file" accept="image/*" className="hidden" onChange={handleCoverUpload} />
      </div>

      <ModernInput label="Titre du livre" value={form.title} onChange={(v) => setForm({ ...form, title: v })} placeholder="Ex: Les Mystères du Congo" />
      <ModernInput label="Auteur" value={form.author} onChange={(v) => setForm({ ...form, author: v })} placeholder="Nom de l'auteur" />

      {/* Description with rich text editor */}
      <div>
        <label className="text-xs font-semibold text-foreground mb-2 block uppercase tracking-wide">Description du livre</label>
        <div className="rounded-xl border border-border overflow-hidden">
          <RichTextEditor content={form.description} onChange={(v) => setForm({ ...form, description: v })} />
        </div>
      </div>

      {/* Price & Rating row */}
      <div className="grid grid-cols-2 gap-3">
        <ModernInput label="Prix" value={form.price} onChange={(v) => setForm({ ...form, price: v })} placeholder="Ex: 12.99$" />
        <ModernInput label="Note (0-5)" value={form.rating} onChange={(v) => setForm({ ...form, rating: v })} placeholder="4.5" />
      </div>

      {/* Category */}
      <div>
        <label className="text-xs font-semibold text-foreground mb-2 block uppercase tracking-wide">Catégorie</label>
        <div className="flex flex-wrap gap-2">
          {bookCategories.map((c) => (
            <button key={c} type="button" onClick={() => setForm({ ...form, category: c })}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${form.category === c ? "bg-primary text-primary-foreground shadow-md" : "bg-secondary text-muted-foreground"}`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* File PDF */}
      <div>
        <label className="text-xs font-semibold text-foreground mb-2 block uppercase tracking-wide">Fichier PDF du livre</label>
        {form.file_url ? (
          <div className="flex items-center gap-2 p-3 bg-card rounded-2xl border border-border">
            <FileText className="w-5 h-5 text-primary" />
            <span className="text-xs text-foreground flex-1 truncate">{form.file_url.split("/").pop()}</span>
            <button onClick={() => setForm({ ...form, file_url: "" })} className="p-1"><X className="w-4 h-4 text-muted-foreground" /></button>
          </div>
        ) : (
          <button onClick={() => fileInputRef.current?.click()} className="w-full h-20 bg-card rounded-2xl border-2 border-dashed border-border hover:border-accent flex flex-col items-center justify-center gap-2 transition-all">
            {uploading ? <Loader2 className="w-5 h-5 animate-spin text-primary" /> : <FileText className="w-5 h-5 text-muted-foreground" />}
            <span className="text-xs text-muted-foreground">{uploading ? "Envoi..." : "Ajouter un fichier PDF"}</span>
          </button>
        )}
        <input ref={fileInputRef} type="file" accept=".pdf" className="hidden" onChange={handleFileUpload} />
      </div>

      <Card className="border-border/50 shadow-sm">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${form.published ? "bg-green-500/10" : "bg-muted"}`}>
              <Globe className={`w-5 h-5 ${form.published ? "text-green-600" : "text-muted-foreground"}`} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Publier</p>
              <p className="text-xs text-muted-foreground">Visible dans la bibliothèque</p>
            </div>
          </div>
          <Switch checked={form.published} onCheckedChange={(v) => setForm({ ...form, published: v })} />
        </CardContent>
      </Card>

      <button onClick={handleSave} disabled={saving}
        className="w-full h-12 bg-gradient-to-r from-primary to-[hsl(var(--brand-blue-light))] text-primary-foreground font-bold text-sm rounded-2xl flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg">
        {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
        {book ? "Enregistrer" : "Ajouter le livre"}
      </button>
    </div>
  );
};

/* ===== Explorer Panel ===== */
const ExplorerPanel = () => {
  const [items, setItems] = useState<Tables<"explorer_items">[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<Tables<"explorer_items"> | null>(null);

  const fetchItems = async () => {
    setLoading(true);
    const { data } = await supabase.from("explorer_items").select("*").order("sort_order", { ascending: true });
    setItems(data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchItems(); }, []);

  const deleteItem = async (id: string) => {
    await supabase.from("explorer_items").delete().eq("id", id);
    toast.success("Élément supprimé");
    fetchItems();
  };

  if (showForm || editItem) {
    return <ExplorerItemForm item={editItem} onSave={() => { setShowForm(false); setEditItem(null); fetchItems(); }} onCancel={() => { setShowForm(false); setEditItem(null); }} />;
  }

  return (
    <div className="px-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground">Explorer la RDC</h2>
          <p className="text-xs text-muted-foreground">{items.length} élément{items.length > 1 ? "s" : ""}</p>
        </div>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-accent to-[hsl(36,95%,58%)] text-primary-foreground text-xs font-bold rounded-xl shadow-md">
          <Plus className="w-4 h-4" /> Ajouter
        </button>
      </div>
      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : items.length === 0 ? (
        <Card className="border-dashed border-2 border-border">
          <CardContent className="py-12 text-center">
            <Compass className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Aucun élément Explorer</p>
          </CardContent>
        </Card>
      ) : (
        items.map((item) => (
          <Card key={item.id} className="border-border/50 shadow-sm overflow-hidden">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center flex-shrink-0">
                <MapPin className="w-6 h-6 text-accent" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground line-clamp-1">{item.title}</p>
                <p className="text-xs text-muted-foreground">{item.category} · Ordre: {item.sort_order}</p>
                <span className={`text-[10px] font-bold ${item.published ? "text-green-600" : "text-muted-foreground"}`}>
                  {item.published ? "✓ Publié" : "Brouillon"}
                </span>
              </div>
              <button onClick={() => setEditItem(item)} className="p-2 hover:bg-accent/10 rounded-xl">
                <Edit className="w-4 h-4 text-accent" />
              </button>
              <button onClick={() => deleteItem(item.id)} className="p-2 hover:bg-destructive/10 rounded-xl">
                <Trash2 className="w-4 h-4 text-destructive" />
              </button>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
};

/* ===== Explorer Item Form ===== */
const ExplorerItemForm = ({ item, onSave, onCancel }: { item?: Tables<"explorer_items"> | null; onSave: () => void; onCancel: () => void }) => {
  const [form, setForm] = useState({
    title: item?.title ?? "",
    description: item?.description ?? "",
    category: item?.category ?? "Général",
    icon: item?.icon ?? "MapPin",
    content: item?.content ?? "",
    image_url: item?.image_url ?? "",
    sort_order: item?.sort_order?.toString() ?? "0",
    published: item?.published ?? false,
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const explorerCategories = ["Histoire", "Géographie", "Culture", "Tourisme", "Général"];
  const iconOptions = ["MapPin", "History", "Users", "Mountain"];

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const ext = file.name.split(".").pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const filePath = `explorer/${fileName}`;
    const { error } = await supabase.storage.from("article-media").upload(filePath, file, { cacheControl: "3600", upsert: false });
    if (error) { toast.error("Erreur lors de l'envoi"); setUploading(false); return; }
    const { data: urlData } = supabase.storage.from("article-media").getPublicUrl(filePath);
    setForm((f) => ({ ...f, image_url: urlData.publicUrl }));
    setUploading(false);
  };

  const handleSave = async () => {
    if (!form.title) { toast.error("Titre requis"); return; }
    setSaving(true);
    try {
      const payload = { ...form, sort_order: parseInt(form.sort_order) || 0 };
      if (item) {
        const { error } = await supabase.from("explorer_items").update(payload).eq("id", item.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("explorer_items").insert(payload);
        if (error) throw error;
      }
      toast.success(item ? "Modifié !" : "Ajouté !");
      onSave();
    } catch (err: any) {
      toast.error("Erreur : " + (err.message || "Erreur inconnue"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-4 pb-8 space-y-5">
      <div className="flex items-center justify-between pt-1">
        <div>
          <h2 className="text-lg font-bold text-foreground">{item ? "Modifier" : "Nouvel élément"}</h2>
          <p className="text-xs text-muted-foreground">Section Explorer la RDC</p>
        </div>
        <button onClick={onCancel} className="p-2 rounded-xl hover:bg-secondary"><X className="w-5 h-5 text-muted-foreground" /></button>
      </div>

      {/* Image - prominent position */}
      <div>
        <label className="text-xs font-semibold text-foreground mb-2 block uppercase tracking-wide">Image de couverture</label>
        {form.image_url ? (
          <div className="relative mb-2">
            <img src={form.image_url} alt="" className="w-full max-h-56 object-cover rounded-2xl border border-border" />
            <button onClick={() => setForm({ ...form, image_url: "" })} className="absolute top-2 right-2 w-8 h-8 bg-background/80 backdrop-blur rounded-full flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button onClick={() => imageInputRef.current?.click()} className="w-full h-32 bg-card rounded-2xl border-2 border-dashed border-border hover:border-accent flex flex-col items-center justify-center gap-2 transition-all">
            {uploading ? <Loader2 className="w-6 h-6 animate-spin text-primary" /> : <Camera className="w-6 h-6 text-muted-foreground" />}
            <span className="text-xs text-muted-foreground">{uploading ? "Envoi..." : "Ajouter une image"}</span>
          </button>
        )}
        <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
      </div>

      <ModernInput label="Titre" value={form.title} onChange={(v) => setForm({ ...form, title: v })} placeholder="Ex: Histoire de la RDC" />

      {/* Description with rich text editor */}
      <div>
        <label className="text-xs font-semibold text-foreground mb-2 block uppercase tracking-wide">Description courte</label>
        <div className="rounded-xl border border-border overflow-hidden">
          <RichTextEditor content={form.description} onChange={(v) => setForm({ ...form, description: v })} />
        </div>
      </div>

      {/* Content with rich text editor */}
      <div>
        <label className="text-xs font-semibold text-foreground mb-2 block uppercase tracking-wide">Contenu détaillé</label>
        <div className="rounded-xl border border-border overflow-hidden">
          <RichTextEditor content={form.content} onChange={(v) => setForm({ ...form, content: v })} />
        </div>
      </div>

      {/* Category & Sort order row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <label className="text-xs font-semibold text-foreground mb-2 block uppercase tracking-wide">Catégorie</label>
          <div className="flex flex-wrap gap-2">
            {explorerCategories.map((c) => (
              <button key={c} type="button" onClick={() => setForm({ ...form, category: c })}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${form.category === c ? "bg-accent text-accent-foreground shadow-md" : "bg-secondary text-muted-foreground"}`}>
                {c}
              </button>
            ))}
          </div>
        </div>
        <ModernInput label="Ordre" value={form.sort_order} onChange={(v) => setForm({ ...form, sort_order: v })} placeholder="0" />
      </div>

      {/* Icon */}
      <div>
        <label className="text-xs font-semibold text-foreground mb-2 block uppercase tracking-wide">Icône</label>
        <div className="flex flex-wrap gap-2">
          {iconOptions.map((ic) => (
            <button key={ic} type="button" onClick={() => setForm({ ...form, icon: ic })}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${form.icon === ic ? "bg-primary text-primary-foreground shadow-md" : "bg-secondary text-muted-foreground"}`}>
              {ic}
            </button>
          ))}
        </div>
      </div>

      <Card className="border-border/50 shadow-sm">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${form.published ? "bg-green-500/10" : "bg-muted"}`}>
              <Globe className={`w-5 h-5 ${form.published ? "text-green-600" : "text-muted-foreground"}`} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Publier</p>
              <p className="text-xs text-muted-foreground">Visible dans Explorer</p>
            </div>
          </div>
          <Switch checked={form.published} onCheckedChange={(v) => setForm({ ...form, published: v })} />
        </CardContent>
      </Card>

      <button onClick={handleSave} disabled={saving}
        className="w-full h-12 bg-gradient-to-r from-accent to-[hsl(36,95%,58%)] text-primary-foreground font-bold text-sm rounded-2xl flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg">
        {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
        {item ? "Enregistrer" : "Ajouter"}
      </button>
    </div>
  );
};

/* ===== Modern Form Input ===== */
const ModernInput = ({
  label,
  value,
  onChange,
  multiline,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  placeholder?: string;
}) => (
  <div>
    <label className="text-xs font-semibold text-foreground mb-2 block uppercase tracking-wide">{label}</label>
    {multiline ? (
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        placeholder={placeholder}
        className="w-full px-4 py-3 bg-card rounded-2xl text-sm text-foreground placeholder:text-muted-foreground/50 outline-none border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none transition-all"
      />
    ) : (
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-12 px-4 bg-card rounded-2xl text-sm text-foreground placeholder:text-muted-foreground/50 outline-none border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
      />
    )}
  </div>
);

/* ===== RDC Info Panel ===== */
const RdcInfoPanel = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [row, setRow] = useState<Tables<"rdc_info"> | null>(null);
  const [form, setForm] = useState({
    area: "",
    population: "",
    capital: "",
    currency: "",
    history_html: "",
    hero_image_url: "" as string | null,
  });

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("rdc_info").select("*").order("updated_at", { ascending: false }).limit(1).maybeSingle();
      if (data) {
        setRow(data);
        setForm({
          area: data.area,
          population: data.population,
          capital: data.capital,
          currency: data.currency,
          history_html: data.history_html ?? "",
          hero_image_url: data.hero_image_url,
        });
      }
      setLoading(false);
    })();
  }, []);

  const handleImage = async (file: File) => {
    setUploading(true);
    const ext = file.name.split(".").pop();
    const path = `rdc/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("article-media").upload(path, file, { upsert: true });
    if (error) { toast.error("Erreur upload"); setUploading(false); return; }
    const { data } = supabase.storage.from("article-media").getPublicUrl(path);
    setForm((f) => ({ ...f, hero_image_url: data.publicUrl }));
    setUploading(false);
  };

  const save = async () => {
    if (!row) return;
    setSaving(true);
    const { error } = await supabase.from("rdc_info").update({
      area: form.area, population: form.population, capital: form.capital,
      currency: form.currency, history_html: form.history_html, hero_image_url: form.hero_image_url,
    }).eq("id", row.id);
    setSaving(false);
    if (error) { toast.error("Erreur: " + error.message); return; }
    toast.success("Informations RDC mises à jour");
  };

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div className="px-4 space-y-4">
      <div>
        <h2 className="text-lg font-bold text-foreground">Informations sur la RDC</h2>
        <p className="text-xs text-muted-foreground">Modifier les faits et l'historique affichés sur la page Explorer</p>
      </div>

      <Card className="border-border/50">
        <CardContent className="p-4 space-y-3">
          <label className="block text-xs font-semibold text-muted-foreground">Image d'en-tête</label>
          {form.hero_image_url && (
            <img src={form.hero_image_url} alt="Hero RDC" className="w-full h-40 object-cover rounded-xl" />
          )}
          <label className="flex items-center justify-center gap-2 h-11 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary transition-colors">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Image className="w-4 h-4" />}
            <span className="text-xs font-medium">{form.hero_image_url ? "Changer l'image" : "Ajouter une image"}</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleImage(e.target.files[0])} />
          </label>
          {form.hero_image_url && (
            <button onClick={() => setForm((f) => ({ ...f, hero_image_url: null }))} className="text-xs text-destructive">Supprimer l'image</button>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        {([
          ["area", "Superficie"],
          ["population", "Population"],
          ["capital", "Capitale"],
          ["currency", "Monnaie"],
        ] as const).map(([k, label]) => (
          <div key={k}>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">{label}</label>
            <input
              type="text"
              value={form[k]}
              onChange={(e) => setForm({ ...form, [k]: e.target.value })}
              className="w-full h-11 px-3 bg-card rounded-xl text-sm outline-none border border-border focus:border-primary"
            />
          </div>
        ))}
      </div>

      <div>
        <label className="block text-xs font-semibold text-muted-foreground mb-1">Historique de la RDC</label>
        <RichTextEditor content={form.history_html} onChange={(v) => setForm({ ...form, history_html: v })} />
      </div>

      <button
        onClick={save}
        disabled={saving}
        className="w-full h-12 bg-primary text-primary-foreground rounded-2xl font-bold flex items-center justify-center gap-2 disabled:opacity-60"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        Enregistrer
      </button>
    </div>
  );
};

export default AdminDashboard;
