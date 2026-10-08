"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Plus, Trash2, Image as ImageIcon, Save } from "lucide-react";
import { toast } from "sonner";

export default function PostersClient({ initialPosters }: { initialPosters: any[] }) {
  const [posters, setPosters] = useState(initialPosters);
  const [isUploading, setIsUploading] = useState(false);
  const router = useRouter();

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be less than 2MB");
      return;
    }

    setIsUploading(true);
    
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const base64String = reader.result as string;
        
        const res = await fetch("/api/admin/posters", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageUrl: base64String,
            title: "New Poster",
            displayOrder: posters.length,
            duration: 5000,
            isActive: true
          }),
        });
        
        if (!res.ok) throw new Error("Upload failed");

        const newPosterRaw = await res.json();
        const newPoster = { ...newPosterRaw, imageUrl: `/api/posters/${newPosterRaw.id}/image` };
        setPosters([...posters, newPoster]);
        toast.success("Poster added successfully");
        router.refresh();
      } catch (error) {
        toast.error("Failed to upload poster");
      } finally {
        setIsUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const updatePoster = async (id: string, updates: any) => {
    try {
      setPosters(posters.map(p => p.id === id ? { ...p, ...updates } : p));
      await fetch(`/api/admin/posters/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      router.refresh();
    } catch (error) {
      toast.error("Failed to update poster");
    }
  };

  const deletePoster = async (id: string) => {
    if (!confirm("Are you sure you want to delete this poster?")) return;
    try {
      setPosters(posters.filter(p => p.id !== id));
      await fetch(`/api/admin/posters/${id}`, {
        method: "DELETE",
      });
      toast.success("Poster deleted");
      router.refresh();
    } catch (error) {
      toast.error("Failed to delete poster");
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Advertising Posters</h1>
          <p className="text-sm text-slate-500 mt-1">Manage hero section carousel images</p>
        </div>
        
        <div className="relative">
          <input 
            type="file" 
            accept="image/*" 
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            onChange={handleFileUpload}
            disabled={isUploading}
          />
          <Button disabled={isUploading}>
            {isUploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
            Upload Poster
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 font-semibold text-slate-700 text-sm">Image</th>
                <th className="px-6 py-4 font-semibold text-slate-700 text-sm">Order</th>
                <th className="px-6 py-4 font-semibold text-slate-700 text-sm">Timing (ms)</th>
                <th className="px-6 py-4 font-semibold text-slate-700 text-sm">Active</th>
                <th className="px-6 py-4 font-semibold text-slate-700 text-sm text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {posters.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    <ImageIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p>No posters uploaded yet.</p>
                  </td>
                </tr>
              )}
              {posters.map((poster) => (
                <tr key={poster.id} className="hover:bg-slate-50/50">
                  <td className="px-6 py-4">
                    <div className="w-32 h-16 relative rounded-md overflow-hidden bg-slate-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={poster.imageUrl} alt="Poster" className="w-full h-full object-cover" />
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <Input 
                      type="number" 
                      value={poster.displayOrder}
                      onChange={(e) => updatePoster(poster.id, { displayOrder: parseInt(e.target.value) || 0 })}
                      className="w-20"
                    />
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Input 
                        type="number" 
                        value={poster.duration}
                        onChange={(e) => updatePoster(poster.id, { duration: parseInt(e.target.value) || 5000 })}
                        className="w-24"
                      />
                      <span className="text-xs text-slate-500">ms</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <input 
                      type="checkbox"
                      checked={poster.isActive} 
                      onChange={(e) => updatePoster(poster.id, { isActive: e.target.checked })}
                      className="w-5 h-5 cursor-pointer accent-primary"
                    />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => deletePoster(poster.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
