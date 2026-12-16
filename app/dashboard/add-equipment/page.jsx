"use client";

import { useRouter } from "next/navigation";
import EquipmentForm from "@/components/EquipmentForm";
import { api } from "@/lib/api";

export default function AddEquipmentPage() {
  const router = useRouter();

  return (
    <section>
      <h1 className="mb-5 text-3xl font-bold tracking-tight">Add Equipment</h1>
      <div className="rounded-box border border-base-300 bg-base-100 p-5 sm:p-6">
        <EquipmentForm
          submitLabel="Create listing"
          successMessage="Equipment added."
          onSubmit={(body) => api("/equipment", { auth: true, method: "POST", body })}
          onSuccess={() => router.replace("/dashboard/my-equipment")}
        />
      </div>
    </section>
  );
}
