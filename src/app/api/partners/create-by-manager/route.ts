import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentUser, canManageMembers } from "@/lib/supabase/auth";
import { createClient } from "@supabase/supabase-js";

function getAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

function generateSlug(name: string): string {
  const accents: Record<string, string> = {
    à: "a", á: "a", â: "a", ã: "a", ä: "a", å: "a",
    è: "e", é: "e", ê: "e", ë: "e",
    ì: "i", í: "i", î: "i", ï: "i",
    ò: "o", ó: "o", ô: "o", õ: "o", ö: "o",
    ù: "u", ú: "u", û: "u", ü: "u",
    ý: "y", ÿ: "y", ñ: "n", ç: "c",
  };
  return name
    .toLowerCase()
    .split("")
    .map((c) => accents[c] || c)
    .join("")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const DEFAULT_PASSWORD = "RoazhonKastell35";

export async function POST(request: Request) {
  const profile = await getCurrentUser();
  if (!profile || !canManageMembers(profile)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const body = await request.json();
  const {
    name, representant, category, sector, contact_email, contact_phone,
    cotisation_montant, cotisation_frequence, cotisation_debut,
  } = body;

  if (!name?.trim()) {
    return NextResponse.json({ error: "Nom du partenaire requis" }, { status: 400 });
  }
  if (!contact_email?.trim()) {
    return NextResponse.json({ error: "Email de connexion requis" }, { status: 400 });
  }
  if (!representant?.trim()) {
    return NextResponse.json({ error: "Nom du représentant requis" }, { status: 400 });
  }

  const admin = getAdminClient();
  const trimmedName = name.trim();
  const email = contact_email.trim().toLowerCase();

  const { data: authUser, error: authError } = await admin.auth.admin.createUser({
    email,
    password: DEFAULT_PASSWORD,
    email_confirm: true,
    user_metadata: {
      full_name: representant.trim(),
      company: trimmedName,
    },
  });

  if (authError) {
    if (authError.message?.includes("already been registered") || authError.message?.includes("already exists")) {
      return NextResponse.json({ error: "Un compte existe déjà avec cet email" }, { status: 400 });
    }
    return NextResponse.json({ error: `Erreur création du compte: ${authError.message}` }, { status: 500 });
  }

  const nameParts = representant.trim().split(/\s+/);
  const firstName = nameParts[0] || "";
  const lastName = nameParts.slice(1).join(" ") || "";

  const { error: profileError } = await admin.from("profiles").upsert({
    id: authUser.user.id,
    email,
    first_name: firstName,
    last_name: lastName,
    roles: ["partenaire"],
  });

  if (profileError) {
    console.error("Profile creation error:", profileError.message);
  }

  let slug = generateSlug(trimmedName);
  const { data: existingSlug } = await admin
    .from("partners")
    .select("id")
    .eq("slug", slug)
    .single();

  if (existingSlug) {
    slug = slug + "-" + Date.now().toString(36);
  }

  const { data: partner, error: partnerError } = await admin
    .from("partners")
    .insert({
      name: trimmedName,
      slug,
      category: category || null,
      sector: sector || null,
      cotisation_montant: cotisation_montant || null,
      cotisation_frequence: cotisation_frequence || null,
      cotisation_debut: cotisation_debut || new Date().toISOString().split("T")[0],
      status: "valide",
      remuneration: false,
      created_by: profile.id,
    })
    .select("id")
    .single();

  if (partnerError || !partner) {
    return NextResponse.json(
      { error: partnerError?.message || "Erreur création partenaire" },
      { status: 500 },
    );
  }

  await admin.from("partner_contacts").insert({
    partner_id: partner.id,
    name: representant.trim(),
    email,
    phone: contact_phone || null,
    is_primary: true,
    sort_order: 0,
  });

  await admin.from("partner_members").insert({
    partner_id: partner.id,
    user_id: authUser.user.id,
  });

  revalidatePath("/espace/partenaires");
  revalidatePath("/partenaires");

  return NextResponse.json({ ok: true, partnerId: partner.id, slug });
}
