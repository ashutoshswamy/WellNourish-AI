import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { sql } from "@/lib/db";
import { z } from "zod";

const shoppingItemSchema = z.object({
  item_name: z.string().min(1).max(200),
  is_checked: z.boolean().default(false),
});

const shoppingUpdateSchema = z.object({ is_checked: z.boolean() });

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const { item_name, is_checked } = shoppingItemSchema.parse(await req.json());

    // Items belong to the active plan, the only list the app shows
    const [item] = await sql`
      insert into shopping_items (user_id, plan_id, item_name, is_checked)
      select user_id, id, ${item_name}::text, ${is_checked}::boolean
      from meal_plans where user_id = ${userId} and status = 'active'
      order by created_at desc limit 1
      returning id, plan_id, item_name, is_checked`;
    if (!item) return new NextResponse("No active plan", { status: 404 });

    return NextResponse.json(item);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return new NextResponse(JSON.stringify(err.issues), { status: 400 });
    }
    console.error("Shopping list POST internal error:", err);
    return new NextResponse("Internal server error", { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const id = new URL(req.url).searchParams.get("id");
    if (!id) return new NextResponse("Missing item id", { status: 400 });

    const { is_checked } = shoppingUpdateSchema.parse(await req.json());

    const rows = await sql`
      update shopping_items set is_checked = ${is_checked}
      where user_id = ${userId} and id::text = ${id} returning id`;
    if (!rows.length) return new NextResponse("Item not found", { status: 404 });
    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return new NextResponse(JSON.stringify(err.issues), { status: 400 });
    }
    console.error("Shopping list PATCH internal error:", err);
    return new NextResponse("Internal server error", { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const id = new URL(req.url).searchParams.get("id");
    if (!id) return new NextResponse("Missing item id", { status: 400 });

    const rows = await sql`
      delete from shopping_items where user_id = ${userId} and id::text = ${id} returning id`;
    if (!rows.length) return new NextResponse("Item not found", { status: 404 });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Shopping list DELETE internal error:", err);
    return new NextResponse("Internal server error", { status: 500 });
  }
}
