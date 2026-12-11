import { useMutation } from "convex/react";
import * as ImagePicker from "expo-image-picker";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

function storageIdFrom(json: unknown) {
  if (typeof json === "object" && json !== null && "storageId" in json && typeof json.storageId === "string") {
    return json.storageId as Id<"_storage">;
  }
  throw new Error("upload response has no storageId");
}

/** Opens the photo library, cropped to `aspect`, and uploads the picked photo; resolves to null when the admin cancels. */
export function usePhotoUpload({ aspect = [4, 3] }: { aspect?: [number, number] } = {}) {
  const generateUploadUrl = useMutation(api.adminCatalog.generatePhotoUploadUrl);
  return async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect,
      quality: 0.7,
    });
    if (picked.canceled) return null;
    const asset = picked.assets[0];
    const body = asset.file ?? (await (await fetch(asset.uri)).blob());
    const response = await fetch(await generateUploadUrl(), {
      method: "POST",
      headers: { "Content-Type": asset.mimeType ?? (body.type || "image/jpeg") },
      body,
    });
    if (!response.ok) throw new Error(`upload failed with ${response.status}`);
    return storageIdFrom(await response.json());
  };
}
