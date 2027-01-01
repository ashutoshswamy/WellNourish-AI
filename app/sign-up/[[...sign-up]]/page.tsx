import { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { AuthForm } from "@/components/global/AuthForm";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Sign Up",
  description: "Create an account on WellNourish AI to get your first hyper-personalized 7-day meal plan and automatic grocery shopping list.",
};

export default async function SignUpPage() {
  if ((await auth()).userId) redirect("/dashboard");
  return <AuthForm mode="sign-up" />;
}
