import { auth } from "@clerk/nextjs/server";
import { getMetrics } from "@/lib/db";
import { DeleteAccount } from "./DeleteAccount";
import { ProfileForm } from "./ProfileForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Profile Settings",
  description: "Update your target weight, height, health goals, and allergies.",
};

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const { userId } = await auth.protect();

  return (
    <>
      <ProfileForm initialData={(await getMetrics(userId)) ?? {}} />
      <DeleteAccount />
    </>
  );
}
