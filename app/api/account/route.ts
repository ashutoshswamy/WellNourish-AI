import { NextResponse } from "next/server";
import { auth, clerkClient, reverificationErrorResponse } from "@clerk/nextjs/server";
import { deleteUserData, releaseLock, takeLock } from "@/lib/db";

/** Permanently deletes the signed-in user: their data, then their sign-in account. */
export async function DELETE() {
  const { userId, has } = await auth();
  if (!userId) return NextResponse.json({ message: "You must be signed in." }, { status: 401 });

  // A session left open on a shared computer is not enough: Clerk asks the user to confirm who they are
  if (!has({ reverification: "strict" })) return reverificationErrorResponse("strict");

  try {
    // A plan still being generated would be saved after the delete and never cleaned up
    if (!(await takeLock(userId))) {
      return NextResponse.json({ message: "A plan is still being generated. Try again in a minute." }, { status: 409 });
    }
    // Data first: if Clerk then fails, the user can still sign in and run this again
    await deleteUserData(userId);
    await (await clerkClient()).users.deleteUser(userId);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Account deletion failed:", error);
    await releaseLock(userId);
    return NextResponse.json(
      { message: "We couldn't finish deleting your account. Please try again, or contact us if it keeps failing." },
      { status: 500 },
    );
  }
}
