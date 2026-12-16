"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { FaGoogle } from "react-icons/fa6";
import Loading from "@/app/loading";
import { uploadImage } from "@/lib/api";
import { authClient, googleEnabled, useAuthFlow } from "@/lib/auth-client";

const uploadsEnabled = Boolean(process.env.NEXT_PUBLIC_IMGBB_KEY);
const passwordHelp = "Use at least 6 characters with an uppercase and a lowercase letter.";

function RegisterForm() {
  const [photoMethod, setPhotoMethod] = useState("url");
  const { busy, continueWithGoogle, finishingGoogle, googleFailed, nextQuery, submit } = useAuthFlow("/register");

  function onSubmit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get("name")).trim();
    const email = String(fields.get("email")).trim();
    const password = String(fields.get("password"));
    const role = fields.get("role");
    const file = fields.get("photoFile");
    let image = String(fields.get("photoUrl") || "").trim();

    if (!name) {
      toast.error("Enter your name.");
      return;
    }

    if (password.length < 6 || !/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
      toast.error(passwordHelp);
      return;
    }

    if (image) {
      let url;
      try {
        url = new URL(image);
      } catch {
        toast.error("Enter a valid HTTP or HTTPS photo URL.");
        return;
      }

      if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) {
        toast.error("Enter a valid HTTP or HTTPS photo URL.");
        return;
      }
      image = url.href;
    }

    void submit(async () => {
      const photo = photoMethod === "upload" && file?.size ? await uploadImage(file) : image;
      return authClient.signUp.email({ name, email, password, role, image: photo || undefined });
    }, "Your GearShed account is ready.");
  }

  if (finishingGoogle) return <Loading />;

  return (
    <section className="auth-card" aria-labelledby="register-heading">
      <h1 id="register-heading" className="text-3xl font-bold tracking-tight">Create an account</h1>
      <p className="mt-2 text-sm text-base-content/75">
        Already a member? <Link className="link link-primary font-semibold" href={`/login${nextQuery}`}>Log in</Link>
      </p>

      {googleFailed && <p role="alert" className="alert alert-error mt-5 text-sm">Google sign-in couldn’t be completed. Please try again.</p>}
      <form onSubmit={onSubmit} className="mt-6">
        <fieldset disabled={busy} className="grid gap-4">
          <label className="auth-field">
            Full name
            <input name="name" autoComplete="name" required className="input w-full" />
          </label>
          <label className="auth-field">
            Email
            <input name="email" type="email" autoComplete="email" required className="input w-full" />
          </label>
          <label className="auth-field">
            Account type
            <select name="role" defaultValue="customer" className="select w-full">
              <option value="customer">Customer</option>
              <option value="owner">Equipment owner</option>
            </select>
          </label>

          <div className="grid gap-2">
            {uploadsEnabled && (
              <label className="auth-field">
                Profile photo (optional)
                <select className="select w-full" value={photoMethod} onChange={(event) => setPhotoMethod(event.target.value)}>
                  <option value="url">Use a photo URL</option>
                  <option value="upload">Upload an image</option>
                </select>
              </label>
            )}
            {photoMethod === "upload" ? (
              <label className="auth-field">
                Image file
                <input name="photoFile" type="file" accept="image/*" className="file-input w-full" />
              </label>
            ) : (
              <label className="auth-field">
                {uploadsEnabled ? "Photo URL" : "Photo URL (optional)"}
                <input name="photoUrl" type="text" inputMode="url" placeholder="https://example.com/photo.jpg" className="input w-full" />
              </label>
            )}
          </div>

          <label className="auth-field">
            Password
            <input name="password" type="password" autoComplete="new-password" required className="input w-full" aria-describedby="register-password-help" />
          </label>
          <p id="register-password-help" className="-mt-2 text-sm text-base-content/75">{passwordHelp}</p>
          <button type="submit" className="btn btn-primary mt-1 w-full">
            {busy ? "Please wait…" : "Create account"}
          </button>
        </fieldset>
      </form>

      {googleEnabled && (
        <>
          <div className="divider text-sm">or</div>
          <button type="button" onClick={continueWithGoogle} disabled={busy} className="btn btn-outline w-full">
            <FaGoogle aria-hidden="true" />
            Continue with Google
          </button>
          <p className="mt-2 text-center text-sm text-base-content/75">New Google accounts start as customers.</p>
        </>
      )}
    </section>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[50vh] items-center justify-center"><span className="loading loading-spinner loading-lg" /></div>}>
      <RegisterForm />
    </Suspense>
  );
}
