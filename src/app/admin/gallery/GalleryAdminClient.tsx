"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Image as ImageIcon,
  Video,
  Plus,
  Trash2,
  Edit,
  Eye,
  EyeOff,
  Upload,
  Link2,
  Loader2,
  Play,
  ExternalLink,
  Search,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { compressImageToBlob } from "@/components/admin/SpecialistDialog";

const GALLERY_CATEGORIES = [
  "Centre",
  "Workshops",
  "Events",
  "Therapy Sessions",
  "Activities",
  "Other",
];

export function GalleryAdminClient({ initialItems }: { initialItems: any[] }) {
  const router = useRouter();
  const [items, setItems] = useState<any[]>(initialItems);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "IMAGE" | "VIDEO">("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [mediaType, setMediaType] = useState<"IMAGE" | "VIDEO">("IMAGE");
  const [uploadMode, setUploadMode] = useState<"LOCAL" | "URL">("LOCAL");
  const [category, setCategory] = useState("Centre");
  const [mediaUrlInput, setMediaUrlInput] = useState("");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [selectedFile, setSelectedFile] = useState<File | Blob | null>(null);
  const [selectedFileName, setSelectedFileName] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");

  // Optional Video Thumbnail State
  const [thumbMode, setThumbMode] = useState<"LOCAL" | "URL">("LOCAL");
  const [thumbFile, setThumbFile] = useState<File | Blob | null>(null);
  const [thumbFileName, setThumbFileName] = useState("");
  const [thumbUrlInput, setThumbUrlInput] = useState("");
  const [thumbPreviewUrl, setThumbPreviewUrl] = useState("");
  const [removeThumbnail, setRemoveThumbnail] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  const clearThumbnail = () => {
    setThumbFile(null);
    setThumbFileName("");
    setThumbUrlInput("");
    if (thumbPreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(thumbPreviewUrl);
    }
    setThumbPreviewUrl("");
    setRemoveThumbnail(false);
    if (thumbInputRef.current) thumbInputRef.current.value = "";
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    setSelectedFileName("");
    if (previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const openAddModal = () => {
    clearSelectedFile();
    clearThumbnail();
    setEditingItem(null);
    setTitle("");
    setDescription("");
    setMediaType("IMAGE");
    setUploadMode("LOCAL");
    setThumbMode("LOCAL");
    setCategory("Centre");
    setMediaUrlInput("");
    setDisplayOrder(String(items.length + 1));
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (item: any) => {
    clearSelectedFile();
    clearThumbnail();
    setEditingItem(item);
    setTitle(item.title || "");
    setDescription(item.description || "");
    setMediaType(item.type === "VIDEO" ? "VIDEO" : "IMAGE");
    const isUrlMode =
      item.videoSource === "URL" || Boolean(item.rawExternalUrl);
    setUploadMode(isUrlMode ? "URL" : "LOCAL");
    setCategory(item.category || "Centre");
    setMediaUrlInput(item.rawExternalUrl || "");
    setDisplayOrder(String(item.displayOrder ?? 0));
    setIsActive(Boolean(item.isActive));
    setPreviewUrl(item.mediaUrl || "");
    if (item.rawExternalThumbnailUrl) {
      setThumbMode("URL");
      setThumbUrlInput(item.rawExternalThumbnailUrl);
    } else {
      setThumbMode("LOCAL");
    }
    if (item.thumbnailUrl) {
      setThumbPreviewUrl(item.thumbnailUrl);
    }
    setModalOpen(true);
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (mediaType === "IMAGE") {
      if (file.size > 15 * 1024 * 1024) {
        toast.error("Image must be less than 15MB");
        e.target.value = "";
        return;
      }
      const compressed = await compressImageToBlob(file);
      const objUrl = URL.createObjectURL(compressed);
      if (previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
      setSelectedFile(compressed);
      setSelectedFileName(file.name);
      setPreviewUrl(objUrl);
    } else {
      if (file.size > 100 * 1024 * 1024) {
        toast.error("Video file must be under 100MB. Use Video URL for larger files.");
        e.target.value = "";
        return;
      }
      const objUrl = URL.createObjectURL(file);
      if (previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
      setSelectedFile(file);
      setSelectedFileName(file.name);
      setPreviewUrl(objUrl);
    }
  };

  const handleThumbnailPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      toast.error("Thumbnail image must be less than 15MB");
      e.target.value = "";
      return;
    }
    const compressed = await compressImageToBlob(file);
    const objUrl = URL.createObjectURL(compressed);
    if (thumbPreviewUrl.startsWith("blob:")) URL.revokeObjectURL(thumbPreviewUrl);
    setThumbFile(compressed);
    setThumbFileName(file.name);
    setThumbPreviewUrl(objUrl);
    setRemoveThumbnail(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Please enter a title");
      return;
    }

    if (!editingItem) {
      if (uploadMode === "LOCAL" && !selectedFile) {
        toast.error(
          mediaType === "VIDEO"
            ? "Please choose a video file from your device"
            : "Please choose an image file from your device"
        );
        return;
      }
      if (uploadMode === "URL" && !mediaUrlInput.trim()) {
        toast.error(
          mediaType === "VIDEO"
            ? "Please enter a video URL (YouTube, Vimeo, or MP4 link)"
            : "Please enter an image URL"
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("title", title.trim());
      fd.append("description", description.trim());
      fd.append("type", mediaType);
      fd.append("category", category);
      fd.append("videoSource", uploadMode);
      fd.append("displayOrder", displayOrder || "0");
      fd.append("isActive", String(isActive));

      if (uploadMode === "LOCAL" && selectedFile) {
        const fname =
          selectedFileName || (mediaType === "VIDEO" ? "video.mp4" : "photo.jpg");
        fd.append("file", selectedFile, fname);
      } else if (uploadMode === "URL" && mediaUrlInput.trim()) {
        fd.append("mediaUrl", mediaUrlInput.trim());
      }

      if (mediaType === "VIDEO") {
        if (removeThumbnail) {
          fd.append("removeThumbnail", "true");
        } else if (thumbMode === "LOCAL" && thumbFile) {
          fd.append("thumbnailFile", thumbFile, thumbFileName || "thumbnail.jpg");
        } else if (thumbMode === "URL" && thumbUrlInput.trim()) {
          fd.append("thumbnailUrl", thumbUrlInput.trim());
        }
      }

      const url = editingItem
        ? `/api/admin/gallery/${editingItem.id}`
        : "/api/admin/gallery";
      const method = editingItem ? "PATCH" : "POST";

      const res = await fetch(url, { method, body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to save gallery item");
      }

      if (editingItem) {
        setItems((prev) => prev.map((it) => (it.id === data.id ? data : it)));
        toast.success("Gallery item updated");
      } else {
        setItems((prev) => [data, ...prev]);
        toast.success("Added to gallery");
      }
      setModalOpen(false);
      clearSelectedFile();
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save gallery item");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (item: any) => {
    try {
      const res = await fetch(`/api/admin/gallery/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setItems((prev) => prev.map((it) => (it.id === data.id ? data : it)));
      toast.success(data.isActive ? "Visible in gallery" : "Hidden from gallery");
      router.refresh();
    } catch {
      toast.error("Failed to toggle visibility");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this item permanently from the gallery?")) return;
    try {
      const res = await fetch(`/api/admin/gallery/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
      setItems((prev) => prev.filter((it) => it.id !== id));
      toast.success("Gallery item deleted");
      router.refresh();
    } catch {
      toast.error("Failed to delete gallery item");
    }
  };

  const filteredItems = items.filter((it) => {
    const matchesType = typeFilter === "ALL" || it.type === typeFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      (it.title || "").toLowerCase().includes(q) ||
      (it.category || "").toLowerCase().includes(q) ||
      (it.description || "").toLowerCase().includes(q);
    return matchesType && matchesSearch;
  });

  const imageCount = items.filter((i) => i.type === "IMAGE").length;
  const videoCount = items.filter((i) => i.type === "VIDEO").length;
  const activeCount = items.filter((i) => i.isActive).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-medium text-[#1C1917]">
            Gallery Management
          </h1>
          <p className="text-[#78716C] mt-1 font-light">
            Upload photos and videos (from device or URL) displayed on the public Gallery page.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild>
            <a href="/gallery" target="_blank" rel="noreferrer">
              <ExternalLink className="w-4 h-4 mr-1.5" />
              View Live Gallery
            </a>
          </Button>
          <Button
            onClick={openAddModal}
            className="bg-[#047857] hover:bg-[#065F46] text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Photo / Video
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-slate-100 shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Total Items</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{items.length}</p>
            </div>
            <ImageIcon className="w-6 h-6 text-slate-400" />
          </CardContent>
        </Card>
        <Card className="border-slate-100 shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-emerald-600">Photos</p>
              <p className="text-2xl font-bold text-emerald-800 mt-1">{imageCount}</p>
            </div>
            <ImageIcon className="w-6 h-6 text-emerald-500" />
          </CardContent>
        </Card>
        <Card className="border-slate-100 shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-amber-600">Videos</p>
              <p className="text-2xl font-bold text-amber-800 mt-1">{videoCount}</p>
            </div>
            <Video className="w-6 h-6 text-amber-500" />
          </CardContent>
        </Card>
        <Card className="border-slate-100 shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-blue-600">Published</p>
              <p className="text-2xl font-bold text-blue-900 mt-1">{activeCount}</p>
            </div>
            <Eye className="w-6 h-6 text-blue-500" />
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="border-slate-100 shadow-sm">
        <CardContent className="p-4 flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
          <div className="flex items-center gap-2 w-full sm:max-w-sm bg-slate-50 border border-slate-200 rounded-md px-3 py-2">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search gallery by title or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full text-sm bg-transparent outline-none"
            />
          </div>

          <div className="flex gap-2">
            {(["ALL", "IMAGE", "VIDEO"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  typeFilter === t
                    ? "bg-[#047857] text-white border-[#047857]"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {t === "ALL" ? "All" : t === "IMAGE" ? "Photos" : "Videos"}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Gallery Items Grid */}
      {filteredItems.length === 0 ? (
        <Card className="border-slate-100 shadow-sm">
          <CardContent className="p-14 text-center text-slate-500">
            No gallery media uploaded yet. Click &ldquo;Add Photo / Video&rdquo; to upload images or videos.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => (
            <Card
              key={item.id}
              className={`border-slate-200 shadow-sm overflow-hidden flex flex-col ${
                !item.isActive ? "opacity-60" : ""
              }`}
            >
              <div className="relative aspect-video bg-slate-900 overflow-hidden">
                {item.type === "IMAGE" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.mediaUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                ) : item.thumbnailUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.thumbnailUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-lg">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </div>
                    </div>
                  </>
                ) : item.embedUrl ? (
                  <div className="w-full h-full flex flex-col items-center justify-center text-white/90 gap-2 bg-slate-800">
                    <Video className="w-9 h-9 text-amber-400" />
                    <span className="text-xs font-medium uppercase tracking-wider">
                      {item.videoProvider} Video
                    </span>
                  </div>
                ) : (
                  <video
                    src={item.mediaUrl}
                    controls
                    preload="metadata"
                    className="w-full h-full object-cover"
                  />
                )}

                <div className="absolute top-2.5 left-2.5 flex gap-1.5">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      item.type === "VIDEO"
                        ? "bg-amber-500 text-slate-950"
                        : "bg-emerald-600 text-white"
                    }`}
                  >
                    {item.type === "VIDEO"
                      ? `Video (${item.videoSource === "LOCAL" ? "Device" : "URL"})`
                      : "Photo"}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-black/60 text-white text-[10px] font-medium">
                    {item.category}
                  </span>
                </div>
              </div>

              <CardContent className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-slate-900 line-clamp-1">{item.title}</h3>
                    <span className="text-[11px] text-slate-400 font-mono">#{item.displayOrder}</span>
                  </div>
                  {item.description && (
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{item.description}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => handleToggleActive(item)}
                    className="h-8 px-2 text-xs text-slate-600"
                  >
                    {item.isActive ? (
                      <>
                        <Eye className="w-3.5 h-3.5 mr-1 text-emerald-600" /> Visible
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5 mr-1 text-slate-400" /> Hidden
                      </>
                    )}
                  </Button>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => openEditModal(item)}
                      className="h-8 w-8 text-slate-500 hover:text-slate-900"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDelete(item.id)}
                      className="h-8 w-8 text-red-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ADD / EDIT MODAL */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? "Edit Gallery Item" : "Upload to Gallery"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4 py-2">
            {/* Media Type Toggle */}
            <div className="space-y-1.5">
              <Label>Media Type *</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (mediaType !== "IMAGE") {
                      clearSelectedFile();
                      setMediaType("IMAGE");
                    }
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-lg border text-sm font-semibold transition-all ${
                    mediaType === "IMAGE"
                      ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                      : "bg-white border-slate-200 text-slate-600"
                  }`}
                >
                  <ImageIcon className="w-4 h-4" /> Photo / Image
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (mediaType !== "VIDEO") {
                      clearSelectedFile();
                      setMediaType("VIDEO");
                    }
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-lg border text-sm font-semibold transition-all ${
                    mediaType === "VIDEO"
                      ? "bg-amber-50 border-amber-500 text-amber-900"
                      : "bg-white border-slate-200 text-slate-600"
                  }`}
                >
                  <Video className="w-4 h-4" /> Video
                </button>
              </div>
            </div>

            {/* Source Mode Toggle (Upload from Device OR URL) */}
            <div className="space-y-1.5">
              <Label>{mediaType === "VIDEO" ? "Video Source *" : "Image Source *"}</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setUploadMode("LOCAL")}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-semibold ${
                    uploadMode === "LOCAL"
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200"
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload from Device
                </button>
                <button
                  type="button"
                  onClick={() => setUploadMode("URL")}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-semibold ${
                    uploadMode === "URL"
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200"
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  {mediaType === "VIDEO" ? "Video URL" : "Image URL"}
                </button>
              </div>
            </div>

            {uploadMode === "LOCAL" ? (
              <div className="space-y-2 p-3.5 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={
                    mediaType === "VIDEO"
                      ? "video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v"
                      : "image/*,.jpg,.jpeg,.png,.webp"
                  }
                  onChange={handleFilePick}
                  className="hidden"
                />
                <div className="flex flex-col items-center text-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="bg-white"
                  >
                    <Upload className="w-4 h-4 mr-1.5" />
                    {selectedFileName
                      ? "Change File"
                      : mediaType === "VIDEO"
                      ? "Select Video from Device"
                      : "Select Photo from Device"}
                  </Button>
                  <span className="text-xs text-slate-500">
                    {selectedFileName
                      ? selectedFileName
                      : mediaType === "VIDEO"
                      ? "MP4, WebM, MOV up to 100MB"
                      : "JPG, PNG, WebP up to 15MB"}
                  </span>
                </div>

                {previewUrl && mediaType === "IMAGE" && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="w-full max-h-44 object-contain rounded-lg mt-2 bg-white"
                  />
                )}
                {previewUrl && mediaType === "VIDEO" && selectedFile && (
                  <video
                    src={previewUrl}
                    controls
                    className="w-full max-h-48 rounded-lg mt-2 bg-black"
                  />
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label>
                  {mediaType === "VIDEO"
                    ? "Video URL (YouTube, Vimeo, or MP4 Link) *"
                    : "Image URL *"}
                </Label>
                <Input
                  type="url"
                  value={mediaUrlInput}
                  onChange={(e) => setMediaUrlInput(e.target.value)}
                  placeholder={
                    mediaType === "VIDEO"
                      ? "https://www.youtube.com/watch?v=... or MP4 URL"
                      : "https://..."
                  }
                />
              </div>
            )}

            {mediaType === "VIDEO" && (
              <div className="space-y-2.5 p-3.5 bg-amber-50/50 rounded-xl border border-amber-200/70">
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-amber-950 font-semibold">
                    Video Thumbnail (Optional)
                  </Label>
                  {(thumbPreviewUrl || thumbUrlInput) && (
                    <button
                      type="button"
                      onClick={() => {
                        clearThumbnail();
                        setRemoveThumbnail(true);
                      }}
                      className="text-xs font-medium text-rose-600 hover:text-rose-700"
                    >
                      Remove Thumbnail
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setThumbMode("LOCAL")}
                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-xs font-semibold ${
                      thumbMode === "LOCAL"
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200"
                    }`}
                  >
                    <Upload className="w-3 h-3" /> Upload Thumbnail
                  </button>
                  <button
                    type="button"
                    onClick={() => setThumbMode("URL")}
                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-xs font-semibold ${
                      thumbMode === "URL"
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200"
                    }`}
                  >
                    <Link2 className="w-3 h-3" /> Thumbnail URL
                  </button>
                </div>

                {thumbMode === "LOCAL" ? (
                  <div className="flex flex-col items-center gap-2 pt-1">
                    <input
                      ref={thumbInputRef}
                      type="file"
                      accept="image/*,.jpg,.jpeg,.png,.webp"
                      onChange={handleThumbnailPick}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => thumbInputRef.current?.click()}
                      className="bg-white h-8 text-xs"
                    >
                      <Upload className="w-3.5 h-3.5 mr-1.5" />
                      {thumbFileName ? "Change Thumbnail Image" : "Select Thumbnail Image"}
                    </Button>
                    <span className="text-[11px] text-slate-500">
                      {thumbFileName || "JPG, PNG, WebP cover image for this video"}
                    </span>
                  </div>
                ) : (
                  <Input
                    type="url"
                    value={thumbUrlInput}
                    onChange={(e) => {
                      setThumbUrlInput(e.target.value);
                      setThumbPreviewUrl(e.target.value);
                      setRemoveThumbnail(false);
                    }}
                    placeholder="https://... (custom cover image URL)"
                    className="bg-white h-9 text-xs"
                  />
                )}

                {thumbPreviewUrl && !removeThumbnail && (
                  <div className="mt-1 rounded-lg overflow-hidden border border-slate-200 bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumbPreviewUrl}
                      alt="Video thumbnail preview"
                      className="w-full max-h-36 object-cover"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Title *</Label>
              <Input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter media title"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                >
                  {GALLERY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Display Order</Label>
                <Input
                  type="number"
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Description (Optional)</Label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short caption or context"
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#00A693]"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-slate-300 text-[#047857]"
              />
              Visible on public Gallery page
            </label>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-[#047857] hover:bg-[#065F46] text-white"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Uploading...
                  </>
                ) : editingItem ? (
                  "Save Changes"
                ) : (
                  "Publish to Gallery"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
