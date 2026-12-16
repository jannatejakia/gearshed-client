export const metadata = { title: "Privacy Policy | GearShed" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-bold">Privacy Policy</h1>
      <div className="mt-6 space-y-4 text-base-content/80">
        <p>GearShed is a student project that demonstrates an equipment rental marketplace. Payments run in Stripe test mode.</p>
        <p>When you register or sign in with Google, we store your name, email address and profile photo to create your account. We also store the listings, favorites and bookings you create, including any phone number and delivery address you enter.</p>
        <p>This information is used only to run the site. Data is stored in MongoDB Atlas, images are hosted on imgbb and checkout is handled by Stripe. We do not sell your data.</p>
        <p>To have your account or data removed, use the contact details on our Contact page.</p>
      </div>
    </div>
  );
}
