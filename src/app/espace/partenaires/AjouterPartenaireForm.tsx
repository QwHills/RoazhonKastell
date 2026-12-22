"use client";

import { useState } from "react";

type Frequence = "mensuel" | "trimestriel" | "semestriel" | "annuel";

interface AjouterPartenaireFormProps {
  onBack: () => void;
  onCreated: (partner: { id: string; name: string }) => void;
}

const FREQUENCES: { value: Frequence; label: string; mois: number }[] = [
  { value: "mensuel", label: "Mensuel", mois: 1 },
  { value: "trimestriel", label: "Trimestriel", mois: 3 },
  { value: "semestriel", label: "Semestriel", mois: 6 },
  { value: "annuel", label: "Annuel", mois: 12 },
];

export default function AjouterPartenaireForm({ onBack, onCreated }: AjouterPartenaireFormProps) {
  const [name, setName] = useState("");
  const [formeJuridique, setFormeJuridique] = useState("");
  const [capitalSocial, setCapitalSocial] = useState("");
  const [adresse, setAdresse] = useState("");
  const [rcsVille, setRcsVille] = useState("");
  const [rcsNumero, setRcsNumero] = useState("");
  const [representant, setRepresentant] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [category, setCategory] = useState("");
  const [sector, setSector] = useState("");
  const [montant, setMontant] = useState<"250" | "500">("250");
  const [frequence, setFrequence] = useState<Frequence>("mensuel");
  const [dateDebut, setDateDebut] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1, 1);
    return d.toISOString().split("T")[0];
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [createdPartner, setCreatedPartner] = useState<{ id: string; name: string } | null>(null);

  const freq = FREQUENCES.find((f) => f.value === frequence)!;
  const montantNum = parseInt(montant);
  const montantPeriode = montantNum * freq.mois;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setError("Le nom du partenaire est requis"); return; }
    if (!representant.trim()) { setError("Le nom du représentant est requis"); return; }
    if (!contactEmail.trim()) { setError("L'email de connexion est requis"); return; }

    setLoading(true);
    setError("");

    const res = await fetch("/api/partners/create-by-manager", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim(),
        forme_juridique: formeJuridique.trim() || null,
        capital_social: capitalSocial.trim() || null,
        adresse: adresse.trim() || null,
        rcs_ville: rcsVille.trim() || null,
        rcs_numero: rcsNumero.trim() || null,
        representant: representant.trim(),
        category: category.trim() || null,
        sector: sector.trim() || null,
        contact_email: contactEmail.trim(),
        contact_phone: contactPhone.trim() || null,
        cotisation_montant: montantNum,
        cotisation_frequence: frequence,
        cotisation_debut: dateDebut,
      }),
    });

    const data = await res.json();
    setLoading(false);

    if (data.error) { setError(data.error); return; }

    setCreatedPartner({ id: data.partnerId, name: name.trim() });
    onCreated({ id: data.partnerId, name: name.trim() });
  }

  async function generateContract() {
    if (!createdPartner) return;
    setLoading(true);

    const { default: jsPDF } = await import("jspdf");
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

    const pw = 210;
    const mg = 25;
    const cw = pw - mg * 2;
    const dateStr = new Date(dateDebut).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
    const todayStr = new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

    function heading(text: string, yPos: number): number {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(30, 80, 160);
      doc.text(text, mg, yPos);
      yPos += 2;
      doc.setDrawColor(30, 80, 160);
      doc.setLineWidth(0.5);
      doc.line(mg, yPos, pw - mg, yPos);
      doc.setTextColor(0, 0, 0);
      return yPos + 8;
    }

    function subHeading(text: string, yPos: number): number {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(30, 80, 160);
      doc.text(text, mg, yPos);
      doc.setTextColor(0, 0, 0);
      return yPos + 7;
    }

    function para(text: string, yPos: number): number {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const lines = doc.splitTextToSize(text, cw);
      if (yPos + lines.length * 5 > 275) { doc.addPage(); yPos = 25; }
      doc.text(lines, mg, yPos);
      return yPos + lines.length * 5 + 3;
    }

    function bullet(text: string, yPos: number): number {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const lines = doc.splitTextToSize(text, cw - 8);
      if (yPos + lines.length * 5 > 275) { doc.addPage(); yPos = 25; }
      doc.text("•", mg + 2, yPos);
      doc.text(lines, mg + 8, yPos);
      return yPos + lines.length * 5 + 2;
    }

    function boldLabel(label: string, value: string, yPos: number): number {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      if (yPos > 275) { doc.addPage(); yPos = 25; }
      doc.text(label, mg + 8, yPos);
      const labelW = doc.getTextWidth(label);
      doc.setFont("helvetica", "normal");
      doc.text(value, mg + 8 + labelW + 1, yPos);
      return yPos + 6;
    }

    let y = 25;

    // Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(30, 80, 160);
    doc.text("CONTRAT DE PRESTATION DE SERVICE", pw / 2, y, { align: "center" });
    y += 8;
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text("Destiné aux métiers connexes à l'immobilier", pw / 2, y, { align: "center" });
    doc.setTextColor(0, 0, 0);
    y += 12;

    // ENTRE
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("ENTRE", mg, y);
    y += 8;

    y = para("Association Loi 1901 Roazhon Kastell, Lillion 35000 Rennes,", y);
    y = para("Ci-après dénommée le « Prestataire »", y);
    y += 3;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("ET", mg, y);
    y += 8;

    let partnerDesc = `${name.trim()}`;
    if (formeJuridique.trim()) partnerDesc += ` (${formeJuridique.trim()})`;
    if (capitalSocial.trim()) partnerDesc += `,\nCapital social : ${capitalSocial.trim()} Euros`;
    if (adresse.trim()) partnerDesc += `,\nDomiciliée au ${adresse.trim()}`;
    if (rcsNumero.trim() && rcsVille.trim()) partnerDesc += `,\nImmatriculée auprès du Registre du Commerce et des Sociétés de ${rcsVille.trim()} sous le numéro ${rcsNumero.trim()} R.C.S. ${rcsVille.trim()}`;
    if (representant.trim()) partnerDesc += `,\nReprésentée par M. ${representant.trim()}`;
    partnerDesc += ",";
    y = para(partnerDesc, y);
    y = para("Ci-après dénommée le « Bénéficiaire »", y);
    y += 3;

    y = para("Ci-après ensemble dénommés les « Parties ».", y);
    y += 3;

    y = para("Le présent contrat de prestation de services est constitué des conditions particulières prévues dans la partie A ci-dessous (ci-après les « Conditions Particulières ») et des conditions générales (ci-après les « Conditions Générales »).", y);
    y += 2;
    y = para("Le présent contrat est l'équivalent commercial d'un contrat d'hébergement hôtelier. L'ensemble de l'espace demeure en la possession et sous le contrôle du Prestataire. Le Bénéficiaire prend acte du fait que le Contrat ne constitue pas une tenance, un bail emphytéotique ni ne confère aucun droit de propriété en sa faveur sur le ou les espaces.", y);
    y += 2;
    y = para("En cas de contradiction entre une ou plusieurs stipulations figurant dans les Conditions Générales ou les Conditions Particulières, la stipulation figurant dans les Conditions Particulières prévaudra.", y);

    // A. CONDITIONS PARTICULIERES
    y += 5;
    y = heading("A. CONDITIONS PARTICULIÈRES", y);

    // A.1
    y = subHeading("A.1 - Obligation du Prestataire à l'égard du bénéficiaire", y);
    y = para("Le Prestataire fournit au Bénéficiaire plusieurs prestations définies ci-dessous au sein d'un espace de travail dont les caractéristiques sont les suivantes :", y);
    y = bullet("Adresse de l'espace : LILLION 35000 RENNES", y);
    y = bullet("Surface totale de l'espace : 550 m² environ", y);
    y += 2;
    y = para("Au titre de la fourniture des prestations incombant au Prestataire au profit du Bénéficiaire, le Prestataire devra laisser accéder le Bénéficiaire à l'Espace dans les conditions suivantes :", y);
    y = bullet("Accès à l'espace de 08h à 20h du Lundi au Samedi. (Hors Événements exceptionnels accordés par Le Prestataire Roazhon Kastell)", y);
    y = bullet("Mise à disposition d'une clé d'accès via une boîte sécurisée ou autres moyens mis en œuvre", y);
    y = bullet("Mise à disposition (porte-brochure etc..), Télévision, tableau etc. - Accès aux espaces communs et équipements", y);
    y = bullet("Paiement des Taxes et charges incluses: électricité / chauffage / eau", y);
    y = bullet("Connexion Internet fibre optique par Wi-Fi ou câble RJ45", y);

    // A.2
    y += 3;
    y = subHeading("A.2 - Durées", y);
    y = boldLabel("Date de début du contrat (prise d'effet) : ", dateStr, y);
    y = boldLabel("Durée initiale et minimum du contrat : ", "6 MOIS", y);
    y = boldLabel("Préavis de résiliation du contrat par le Bénéficiaire : ", "1 MOIS", y);
    y = boldLabel("Préavis de résiliation du contrat par le Prestataire : ", "0 jour", y);

    // A.3
    y += 3;
    y = subHeading("A.3 - Tarifs", y);
    y = boldLabel("Prix total des prestations : ", `${montantNum} € TTC (Hors participations éventuelles lors d'événements exceptionnels)`, y);
    const freqLabel = freq.value === "mensuel" ? "Prélèvement SEPA" :
                      freq.value === "trimestriel" ? "Virement trimestriel" :
                      freq.value === "semestriel" ? "Virement semestriel" :
                      "Virement annuel";
    y = boldLabel("Modalité de paiement : ", freqLabel, y);
    if (freq.mois > 1) {
      y = boldLabel("Montant par échéance : ", `${montantPeriode} € TTC`, y);
    }

    y += 1;
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    const nb = "NB: Le Prestataire pourra faire évoluer le tarif des prestations à tout moment après la durée initiale et minimum du contrat. Le Prestataire devra notifier le Bénéficiaire au moins 3 mois avant toute modification du Tarif. Cette notification pourra être faite par email ou lettre recommandée avec avis de réception.";
    const nbLines = doc.splitTextToSize(nb, cw);
    if (y + nbLines.length * 4 > 275) { doc.addPage(); y = 25; }
    doc.text(nbLines, mg, y);
    y += nbLines.length * 4 + 3;
    doc.setFont("helvetica", "normal");

    // A.4
    y += 2;
    y = subHeading("A.4 - Modalités de paiement", y);
    if (freq.value === "mensuel") {
      y = bullet("Paiement des adhésions mensuelles par prélèvement SEPA du 1 au 5 du mois en cours.", y);
    } else {
      y = bullet(`Règlement par virement autorisé, exclusivement si ${freq.label.toLowerCase()} et prise d'effet à date de signature du contrat.`, y);
    }
    y = bullet("Chaque mois entamé est dû dans sa totalité.", y);

    // A.5
    y += 2;
    y = subHeading("A.5 - Garanties", y);
    if (freq.value === "mensuel") {
      y = bullet("Dépôt de garantie : Un mois d'adhésion pour les paiements mensuels.", y);
    } else {
      y = bullet(`Dépôt de garantie : Exonération pour un paiement ${freq.label.toLowerCase()}.`, y);
    }

    // A.6
    y += 2;
    y = subHeading("A.6 - État des lieux", y);
    y = para("Le Bénéficiaire est tenu de respecter l'ensemble du site et d'être soigneux avec les matériels mis à sa disposition. En cas de manquement le Bénéficiaire pourrait se voir redevable du montant de remise en état ou du remplacement des matériels.", y);

    // A.7
    y += 2;
    y = subHeading("A.7 - Documents à remettre", y);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    if (y > 270) { doc.addPage(); y = 25; }
    doc.text("Documents à remettre à L'Hébergeur :", mg, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    y = bullet("Kbis original de moins de 3 mois de la société", y);
    y = bullet("Copie identité du représentant légal", y);

    // B. CONDITIONS GENERALES
    y += 5;
    if (y > 240) { doc.addPage(); y = 25; }
    y = heading("B. CONDITIONS GÉNÉRALES", y);

    y = subHeading("B.1: Objet", y);
    y = para("Le Contrat de prestation de services a pour objet la fourniture de plusieurs prestations d'ordre logistique et bureautique, outre l'accès à des services. Le présent contrat est l'équivalent commercial d'un contrat d'hébergement hôtelier. L'ensemble de l'espace demeure en la possession et sous le contrôle du Prestataire. Le bénéficiaire prend acte du fait que le Contrat ne constitue pas une tenance, un bail emphytéotique ni ne confère aucun droit de propriété en sa faveur sur le ou les espaces.", y);
    y = para("L'adresse de l'Espace ne pourra en aucun cas être utilisée comme siège social, comme établissement secondaire ou comme lieu principal d'activité du Bénéficiaire.", y);

    y += 2;
    y = subHeading("B.2: Prestations", y);
    y = para("Le Prestataire s'engage, au profit du Bénéficiaire, les Prestations énumérées dans les conditions particulières composées de l'accès à un ou plusieurs Espaces ainsi que de Prestations de services.", y);

    y += 2;
    y = subHeading("B.2.1 Accès à l'Espace", y);
    y = para("Aux termes du Contrat, le Bénéficiaire bénéficie d'accès à l'Espace ayant un usage exclusif d'espace de travail et de réseautage lié à son activité, la réception de clientèle se fera dans les espaces dédiés non accessibles aux Mandataires IAD. Aucun autre usage qu'un usage d'espace de travail ne pourra être toléré, étant précisé que toute violation de cette stipulation entraînera automatiquement la résiliation du Contrat.", y);

    y += 2;
    y = subHeading("B.3: Obligations des parties", y);
    doc.setFont("helvetica", "bold"); doc.setFontSize(10);
    if (y > 270) { doc.addPage(); y = 25; }
    doc.text("B.3.1 Obligations du Prestataire", mg, y); y += 6;
    doc.setFont("helvetica", "normal");
    y = para("Durant la durée d'exécution du Contrat, le Prestataire s'engage à fournir au Bénéficiaire les prestations des services listés dans les Conditions Particulières. Le prestataire n'est pas responsable des problèmes techniques et du temps de réparation d'un appareil ou autre.", y);

    doc.setFont("helvetica", "bold"); doc.setFontSize(10);
    if (y > 270) { doc.addPage(); y = 25; }
    doc.text("B.3.2 Obligations du Bénéficiaire", mg, y); y += 6;
    doc.setFont("helvetica", "normal");
    y = para("Durant l'exécution du Contrat, le Bénéficiaire s'engage à:", y);
    y = bullet("Ne jamais utiliser l'adresse de l'Espace comme siège social ou établissement;", y);
    y = bullet("Tenir informé le Prestataire de toute modification concernant son activité;", y);
    y = bullet("Déclarer tout changement relatif à sa forme juridique et son objet;", y);
    y = bullet("Contracter une assurance multirisque bureau couvrant son accès aux Espaces;", y);

    y += 2;
    y = subHeading("B.5: Durée", y);
    y = para("Le Contrat est consenti pour une durée minimale comme défini dans les Conditions Particulières.", y);

    y += 2;
    y = subHeading("B.6: Résiliation", y);
    y = para("Le présent Contrat pourra être résilié, à l'issue de la durée minimale du Contrat, à tout moment par l'une ou l'autre des parties par lettre recommandée avec avis de réception (ou par email avec réponse accusant réception) et moyennant un préavis minimum comme prévu dans les Conditions Particulières.", y);

    y += 2;
    y = subHeading("B.7: Tarifs des Prestations", y);
    y = para("Les Prestations visées dans les Conditions Particulières sont fournies moyennant des frais mensuels de la somme déterminée dans les Conditions Particulières. Le Prix correspondant à la fourniture des Prestations est payable mensuellement par virement au plus tard le 5 de chaque mois en comptant ou annuellement.", y);

    y += 2;
    y = subHeading("B.8: Sous-location ou accès à l'espace", y);
    y = para("Sauf autorisation exceptionnelle mentionnée dans les conditions particulières ou par avenant à ce présent Contrat, Le Bénéficiaire n'aura en aucun cas le droit de sous-louer, donner accès l'Espace à un tiers ou de prêter les clés, hors prestations permises par le présent Contrat.", y);

    y += 2;
    y = subHeading("B.9: Assurance", y);
    y = para("Le Bénéficiaire est responsable du matériel qu'il entrepose dans son espace. Il est vivement conseillé au Bénéficiaire de s'assurer pour son activité professionnelle (assurance responsabilité civile professionnelle) et pour les espaces qu'il occupe (assurance multirisque bureaux).", y);

    y += 2;
    y = subHeading("B.10: Confidentialité", y);
    y = para("Les Parties s'engagent à traiter comme confidentielles toutes informations qu'elles seraient amenées à obtenir dans le cadre de ce Contrat.", y);

    y += 2;
    y = subHeading("B.11: Responsabilité des Parties", y);
    y = para("Dans la limite maximale admise par le droit français, le Prestataire décline toute responsabilité à l'égard du Bénéficiaire en raison de la perte ou d'un dommage subi par le Client en relation avec le présent Contrat, avec les Prestations, le ou les Espaces, à moins que la perte ou le dommage ne résulte d'un acte intentionnel ou d'une négligence du Prestataire.", y);

    y += 2;
    y = subHeading("Article 13: Attribution de juridiction", y);
    y = para("Tout litige pouvant survenir entre les Parties à l'occasion de l'exécution du présent contrat devra être porté devant le Tribunal de commerce de RENNES.", y);

    y += 2;
    y = subHeading("Article 14: Élection de domicile", y);
    y = para("Pour l'exécution des présentes et signification de tous actes les Parties élisent domicile en leurs sièges sociaux respectifs.", y);

    // Signatures
    y += 8;
    if (y > 240) { doc.addPage(); y = 25; }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Fait à Rennes, le ${todayStr}.`, mg, y);
    y += 5;
    doc.text("En deux originaux.", mg, y);
    y += 12;

    const colW = cw / 2;
    doc.setFillColor(230, 236, 245);
    doc.rect(mg, y, colW, 10, "F");
    doc.rect(mg + colW, y, colW, 10, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("Pour Le Prestataire, Roazhon Kastell", mg + 3, y + 7);
    doc.text(`Pour Le Bénéficiaire, ${name.trim()}`, mg + colW + 3, y + 7);
    y += 12;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("(Représentée par M. Gianni SCHIARITI)", mg + 3, y);
    doc.text(`(Représentée par M. ${representant.trim()})`, mg + colW + 3, y);
    y += 25;

    doc.setDrawColor(180);
    doc.setLineWidth(0.3);
    doc.line(mg + 3, y, mg + 60, y);
    doc.line(mg + colW + 3, y, mg + colW + 60, y);
    y += 5;
    doc.setFontSize(8);
    doc.text("Signature", mg + 3, y);
    doc.text("Signature", mg + colW + 3, y);

    const blob = doc.output("blob");
    const url = URL.createObjectURL(blob);
    setPdfUrl(url);
    setLoading(false);
  }

  function downloadPdf() {
    if (!pdfUrl) return;
    const link = document.createElement("a");
    link.href = pdfUrl;
    const slug = name.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
    link.download = `contrat-prestation-${slug}.pdf`;
    link.click();
  }

  if (createdPartner && pdfUrl) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-zinc-900 mb-2">Partenaire créé</h2>
        <p className="text-zinc-500 mb-2">{createdPartner.name} a été ajouté et le contrat est prêt.</p>
        <p className="text-zinc-400 text-sm mb-6">Un compte de connexion a été créé avec l&apos;email {contactEmail}.</p>
        <div className="flex flex-col gap-3 items-center">
          <button onClick={downloadPdf} className="px-6 py-3 bg-zinc-900 text-white rounded-xl text-sm font-semibold hover:bg-zinc-800 inline-flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Télécharger le contrat PDF
          </button>
          <button onClick={onBack} className="text-sm text-zinc-400 hover:text-zinc-600">Retour à la liste</button>
        </div>
      </div>
    );
  }

  if (createdPartner) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-zinc-900 mb-2">Partenaire créé</h2>
        <p className="text-zinc-500 mb-6">{createdPartner.name} a été ajouté avec succès.</p>
        <div className="flex flex-col gap-3 items-center">
          <button onClick={generateContract} disabled={loading} className="px-6 py-3 bg-zinc-900 text-white rounded-xl text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50 inline-flex items-center gap-2">
            {loading ? (
              <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Génération…</>
            ) : (
              <><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>Générer le contrat PDF</>
            )}
          </button>
          <button onClick={onBack} className="text-sm text-zinc-400 hover:text-zinc-600">Retour à la liste</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <button onClick={onBack} className="mb-6 inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-600 transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
        Retour à la liste
      </button>

      <h1 className="text-2xl font-bold text-zinc-900 mb-8">Ajouter un partenaire</h1>

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-8">
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-zinc-800">Informations de la société</h2>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Nom de la société *</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex : ARROW Conseil & Formation" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" required />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Forme juridique</label>
              <input type="text" value={formeJuridique} onChange={(e) => setFormeJuridique(e.target.value)} placeholder="SASU, SAS, SARL…" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Capital social (€)</label>
              <input type="text" value={capitalSocial} onChange={(e) => setCapitalSocial(e.target.value)} placeholder="4 000,00" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Adresse du siège social</label>
            <input type="text" value={adresse} onChange={(e) => setAdresse(e.target.value)} placeholder="1 place Delorme 44000 Nantes" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">RCS - Ville</label>
              <input type="text" value={rcsVille} onChange={(e) => setRcsVille(e.target.value)} placeholder="Nantes" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">RCS - Numéro</label>
              <input type="text" value={rcsNumero} onChange={(e) => setRcsNumero(e.target.value)} placeholder="848 670 857" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Catégorie</label>
              <input type="text" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Diagnostic, Courtier…" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Secteur</label>
              <input type="text" value={sector} onChange={(e) => setSector(e.target.value)} placeholder="Rennes, Bretagne…" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-zinc-800">Représentant légal & contact</h2>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Nom du représentant *</label>
            <input type="text" value={representant} onChange={(e) => setRepresentant(e.target.value)} placeholder="Vincent Prévot" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" required />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Email de connexion *</label>
              <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="contact@exemple.fr" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" required />
              <p className="text-xs text-zinc-400 mt-1">Un compte sera créé avec cet email</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Téléphone</label>
              <input type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="06 12 34 56 78" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-zinc-800">Conditions du contrat</h2>

          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-3">Montant mensuel de la cotisation</label>
            <div className="grid grid-cols-2 gap-3">
              {(["250", "500"] as const).map((m) => (
                <button key={m} type="button" onClick={() => setMontant(m)} className={`p-4 rounded-xl border-2 text-center transition-all ${montant === m ? "border-zinc-900 bg-zinc-50" : "border-zinc-200 hover:border-zinc-300"}`}>
                  <span className="text-2xl font-bold text-zinc-900">{m} €</span>
                  <span className="block text-sm text-zinc-500 mt-1">par mois</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-3">Fréquence de paiement</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {FREQUENCES.map((f) => (
                <button key={f.value} type="button" onClick={() => setFrequence(f.value)} className={`p-4 rounded-xl border-2 text-center transition-all ${frequence === f.value ? "border-zinc-900 bg-zinc-50" : "border-zinc-200 hover:border-zinc-300"}`}>
                  <span className="text-base font-bold text-zinc-900">{f.label}</span>
                  <span className="block text-sm text-zinc-500 mt-1">{montantNum * f.mois} € / {f.value === "mensuel" ? "mois" : f.value === "trimestriel" ? "trim." : f.value === "semestriel" ? "sem." : "an"}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Date de début du contrat</label>
            <input type="date" value={dateDebut} onChange={(e) => setDateDebut(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
          </div>
        </div>

        <div className="p-4 bg-zinc-50 rounded-xl space-y-1">
          <p className="text-sm font-medium text-zinc-700">Récapitulatif</p>
          <p className="text-sm text-zinc-600">
            {name.trim() || "…"} {formeJuridique.trim() ? `(${formeJuridique.trim()})` : ""} {representant.trim() ? `— repr. par ${representant.trim()}` : ""}
          </p>
          <p className="text-sm text-zinc-600">
            {montantNum} € / mois — paiement {freq.label.toLowerCase()} ({montantPeriode} € / {freq.value === "mensuel" ? "mois" : freq.value === "trimestriel" ? "trimestre" : freq.value === "semestriel" ? "semestre" : "an"})
          </p>
          <p className="text-sm text-zinc-600">Début du contrat : {new Date(dateDebut).toLocaleDateString("fr-FR")}</p>
          {contactEmail.trim() && <p className="text-sm text-zinc-500">Compte de connexion : {contactEmail.trim()}</p>}
        </div>

        {error && <div className="p-3 bg-red-50 text-red-700 rounded-xl text-sm">{error}</div>}

        <button type="submit" disabled={loading || !name.trim() || !representant.trim() || !contactEmail.trim()} className="w-full py-3 bg-zinc-900 text-white rounded-xl text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50 transition-colors">
          {loading ? "Création en cours…" : "Créer le partenaire"}
        </button>
      </form>
    </div>
  );
}
