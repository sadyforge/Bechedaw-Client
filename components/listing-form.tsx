"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1";

type Category = { _id: string; name: string };
type Listing = {
  title: string;
  description: string;
  images: string[];
  priceMinor: number;
  categoryId: string;
  condition: string;
  location: string;
};

type Props = {
  listingId?: string;
  onSubmitted?: () => void;
  onCancel?: () => void;
};

/** Shared create/edit form. Used by the standalone pages and the in-dashboard panel. */
export default function ListingForm({ listingId, onSubmitted, onCancel }: Props) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(Boolean(listingId));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`${apiBaseUrl}/categories?activeOnly=true`).then((response) => response.json() as Promise<{ data?: Category[] }>),
      listingId
        ? fetch(`${apiBaseUrl}/listings/mine/${listingId}`, { credentials: "include", cache: "no-store" }).then((response) => response.ok ? response.json() as Promise<{ data?: Listing }> : null)
        : Promise.resolve(null)
    ])
      .then(([categoryBody, listingBody]) => {
        if (!active) return;
        setCategories(categoryBody.data ?? []);
        if (listingBody?.data) {
          setListing(listingBody.data);
          setExistingImages(listingBody.data.images ?? []);
        } else if (listingId) setError("Could not load this listing");
      })
      .catch(() => { if (active) setError("Could not load form data"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [listingId]);

  function chooseFiles(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    if (existingImages.length + files.length + selected.length > 10) {
      setError("You can upload a maximum of 10 images");
      return;
    }
    const valid = selected.filter((file) => file.size <= 5 * 1024 * 1024 && ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type));
    if (valid.length !== selected.length) setError("Only JPG, PNG, WEBP or GIF images under 5 MB are allowed");
    setFiles((current) => [...current, ...valid]);
    setPreviews((current) => [...current, ...valid.map((file) => URL.createObjectURL(file))]);
    if (fileInput.current) fileInput.current.value = "";
  }

  function removeFile(index: number) {
    setFiles((current) => current.filter((_, position) => position !== index));
    setPreviews((current) => current.filter((_, position) => position !== index));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const form = new FormData(event.currentTarget);
      if (!existingImages.length && !files.length) throw new Error("Please upload at least one product image");
      const uploaded: string[] = [];
      for (const file of files) {
        const upload = new FormData();
        upload.append("file", file);
        const uploadResponse = await fetch(`${apiBaseUrl}/uploads/image`, { method: "POST", body: upload });
        const uploadBody = await uploadResponse.json() as { data?: { url: string }; message?: string };
        if (!uploadResponse.ok || !uploadBody.data?.url) throw new Error(uploadBody.message || "Image upload failed");
        uploaded.push(uploadBody.data.url);
      }
      const payload = {
        title: form.get("title"),
        description: form.get("description"),
        categoryId: form.get("categoryId"),
        condition: form.get("condition"),
        location: form.get("location"),
        priceMinor: Math.round(Number(form.get("price")) * 100),
        images: [...existingImages, ...uploaded]
      };
      const response = await fetch(listingId ? `${apiBaseUrl}/listings/${listingId}` : `${apiBaseUrl}/listings`, {
        method: listingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload)
      });
      const body = await response.json() as { message?: string };
      if (!response.ok) throw new Error(body.message || "Listing submission failed");
      setMessage(listingId ? "Listing updated" : "Listing submitted for admin approval");
      if (!listingId) {
        event.currentTarget.reset();
        setFiles([]);
        setPreviews([]);
        setExistingImages([]);
      }
      onSubmitted?.();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Listing submission failed");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="adminEmpty"><strong>Loading listing...</strong></div>;

  const imageCount = existingImages.length + files.length;
  return (
    <form className="listingForm" onSubmit={submit}>
      <div className="listingFormIntro">
        <div><p className="eyebrow">{listingId ? "Edit product" : "New product"}</p><h2>{listingId ? "Update your listing." : "Give your item a second life."}</h2><p>Share clear details and images. Your listing is reviewed before it goes live.</p></div>
        <span className="statusBadge">Pending approval</span>
      </div>
      <section className="listingFormSection">
        <div className="sectionTitle"><span>01</span><div><h3>Product details</h3><p>Tell buyers what they need to know.</p></div></div>
        <div className="listingFieldGrid">
          <label>Title<input name="title" defaultValue={listing?.title ?? ""} placeholder="e.g. iPhone 13 128GB" minLength={5} maxLength={120} required /></label>
          <label>Location<input name="location" defaultValue={listing?.location ?? ""} placeholder="e.g. Dhanmondi, Dhaka" minLength={2} required /></label>
        </div>
        <label>Description<textarea name="description" defaultValue={listing?.description ?? ""} rows={6} placeholder="Describe condition, age, included accessories and any important details..." minLength={20} required /></label>
      </section>
      <section className="listingFormSection">
        <div className="sectionTitle"><span>02</span><div><h3>Category and price</h3><p>Help buyers find and understand your item.</p></div></div>
        <div className="listingFieldGrid three">
          <label>Category<select name="categoryId" defaultValue={listing?.categoryId ?? ""} required><option value="">Select category</option>{categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}</select></label>
          <label>Condition<select name="condition" defaultValue={listing?.condition ?? ""} required><option value="">Select condition</option><option value="new">New</option><option value="like-new">Like new</option><option value="used">Used</option><option value="refurbished">Refurbished</option></select></label>
          <label>Price (BDT)<input type="number" name="price" defaultValue={listing ? listing.priceMinor / 100 : ""} min="1" step="0.01" placeholder="0.00" required /></label>
        </div>
      </section>
      <section className="listingFormSection">
        <div className="sectionTitle"><span>03</span><div><h3>Product images</h3><p>Use clear photos from different angles.</p></div></div>
        <input ref={fileInput} className="hiddenFileInput" type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" onChange={chooseFiles} />
        <button className="imageDropzone" type="button" onClick={() => fileInput.current?.click()}><span className="uploadIcon">↑</span><strong>Click to upload product images</strong><small>JPG, PNG, WEBP or GIF · Up to 10 images · 5 MB each</small></button>
        {(existingImages.length > 0 || previews.length > 0) && <div className="imagePreviewGrid">
          {existingImages.map((image, index) => <div className="imagePreview" key={`existing-${image}-${index}`}><img src={image} alt={`Existing image ${index + 1}`} /><button type="button" onClick={() => setExistingImages((current) => current.filter((_, position) => position !== index))} aria-label={`Remove image ${index + 1}`}>×</button>{index === 0 && <span>Cover image</span>}</div>)}
          {previews.map((preview, index) => <div className="imagePreview" key={`new-${preview}-${index}`}><img src={preview} alt={`Preview ${index + 1}`} /><button type="button" onClick={() => removeFile(index)} aria-label={`Remove image ${index + 1}`}>×</button></div>)}
        </div>}
        <p className="uploadCount">{imageCount}/10 images selected</p>
      </section>
      {message && <p className="successMessage">{message}</p>}
      {error && <p className="errorMessage">{error}</p>}
      <div className="listingFormFooter">
        <p>Your listing is saved as <strong>pending</strong> until an admin approves it.</p>
        <div className="buttonRow">
          {onCancel && <button className="outlineButton" type="button" onClick={onCancel}>Cancel</button>}
          <button className="button" type="submit" disabled={saving}>{saving ? "Uploading and saving..." : listingId ? "Save changes" : "Submit for approval"}</button>
        </div>
      </div>
    </form>
  );
}
