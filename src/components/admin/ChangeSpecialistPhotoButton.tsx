"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { compressImageToBlob } from "./SpecialistDialog";

export function ChangeSpecialistPhotoButton({
  specialistId,
  specialistName,
}: {
  specialistId: string;
  specialistName: string;
}) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      toast.error("Image must be less than 15MB");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setUploading(true);
    try {
      const uploadBlob = await compressImageToBlob(file);
      const fd = new FormData();
      fd.append("file", uploadBlob, "photo.jpg");

      const res = await fetch(`/api/admin/specialists/${specialistId}`, {
        method: "PATCH",
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to update photo");
      toast.success(`Updated photo for ${specialistName}`);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to update photo");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.jpg,.jpeg,.png,.webp"
        onChange={handleFileChange}
        className="hidden"
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="w-full sm:w-auto text-slate-700"
      >
        {uploading ? (
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
        ) : (
          <Camera className="w-4 h-4 mr-2 text-primary" />
        )}
        Change Photo
      </Button>
    </>
  );
}
