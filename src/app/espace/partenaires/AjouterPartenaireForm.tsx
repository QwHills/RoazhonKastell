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
    if (!representant.trim()) { setError("Le nom du repr\u00e9sentant est requis"); return; }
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
      doc.text("\u2022", mg + 2, yPos);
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
    doc.text("Destin\u00e9 aux m\u00e9tiers connexes \u00e0 l'immobilier", pw / 2, y, { align: "center" });
    doc.setTextColor(0, 0, 0);
    y += 12;

    // ENTRE
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("ENTRE", mg, y);
    y += 8;

    y = para("Association Loi 1901 Roazhon Kastell, Lillion 35000 Rennes,", y);
    y = para("Ci-apr\u00e8s d\u00e9nomm\u00e9e le \u00ab Prestataire \u00bb", y);
    y += 3;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("ET", mg, y);
    y += 8;

    let partnerDesc = `${name.trim()}`;
    if (formeJuridique.trim()) partnerDesc += ` (${formeJuridique.trim()})`;
    if (capitalSocial.trim()) partnerDesc += `,\nCapital social : ${capitalSocial.trim()} Euros`;
    if (adresse.trim()) partnerDesc += `,\nDomicili\u00e9e au ${adresse.trim()}`;
    if (rcsNumero.trim() && rcsVille.trim()) partnerDesc += `,\nImmatricul\u00e9e aupr\u00e8s du Registre du Commerce et des Soci\u00e9t\u00e9s de ${rcsVille.trim()} sous le num\u00e9ro ${rcsNumero.trim()} R.C.S. ${rcsVille.trim()}`;
    if (representant.trim()) partnerDesc += `,\nRepr\u00e9sent\u00e9e par M. ${representant.trim()}`;
    partnerDesc += ",";
    y = para(partnerDesc, y);
    y = para("Ci-apr\u00e8s d\u00e9nomm\u00e9e le \u00ab B\u00e9n\u00e9ficiaire \u00bb", y);
    y += 3;

    y = para("Ci-apr\u00e8s ensemble d\u00e9nomm\u00e9s les \u00ab Parties \u00bb.", y);
    y += 3;

    y = para("Le pr\u00e9sent contrat de prestation de services est constitu\u00e9 des conditions particuli\u00e8res pr\u00e9vues dans la partie A ci-dessous (ci-apr\u00e8s les \u00ab Conditions Particuli\u00e8res \u00bb) et des conditions g\u00e9n\u00e9rales (ci-apr\u00e8s les \u00ab Conditions G\u00e9n\u00e9rales \u00bb).", y);
    y += 2;
    y = para("Le pr\u00e9sent contrat est l'\u00e9quivalent commercial d'un contrat d'h\u00e9bergement h\u00f4telier. L'ensemble de l'espace demeure en la possession et sous le contr\u00f4le du Prestataire. Le B\u00e9n\u00e9ficiaire prend acte du fait que le Contrat ne constitue pas une tenance, un bail emphyt\u00e9otique ni ne conf\u00e8re aucun droit de propri\u00e9t\u00e9 en sa faveur sur le ou les espaces.", y);
    y += 2;
    y = para("En cas de contradiction entre une ou plusieurs stipulations figurant dans les Conditions G\u00e9n\u00e9rales ou les Conditions Particuli\u00e8res, la stipulation figurant dans les Conditions Particuli\u00e8res pr\u00e9vaudra.", y);

    // A. CONDITIONS PARTICULIERES
    y += 5;
    y = heading("A. CONDITIONS PARTICULI\u00c8RES", y);

    // A.1
    y = subHeading("A.1 - Obligation du Prestataire \u00e0 l'\u00e9gard du b\u00e9n\u00e9ficiaire", y);
    y = para("Le Prestataire fournit au B\u00e9n\u00e9ficiaire plusieurs prestations d\u00e9finies ci-dessous au sein d'un espace de travail dont les caract\u00e9ristiques sont les suivantes :", y);
    y = bullet("Adresse de l'espace : LILLION 35000 RENNES", y);
    y = bullet("Surface totale de l'espace : 550 m\u00b2 environ", y);
    y += 2;
    y = para("Au titre de la fourniture des prestations incombant au Prestataire au profit du B\u00e9n\u00e9ficiaire, le Prestataire devra laisser acc\u00e9der le B\u00e9n\u00e9ficiaire \u00e0 l'Espace dans les conditions suivantes :", y);
    y = bullet("Acc\u00e8s \u00e0 l'espace de 08h \u00e0 20h du Lundi au Samedi. (Hors \u00c9v\u00e9nements exceptionnels accord\u00e9s par Le Prestataire Roazhon Kastell)", y);
    y = bullet("Mise \u00e0 disposition d'une cl\u00e9 d'acc\u00e8s via une bo\u00eete s\u00e9curis\u00e9e ou autres moyens mis en \u0153uvre", y);
    y = bullet("Mise \u00e0 disposition (porte-brochure etc..), T\u00e9l\u00e9vision, tableau etc. - Acc\u00e8s aux espaces communs et \u00e9quipements", y);
    y = bullet("Paiement des Taxes et charges incluses: \u00e9lectricit\u00e9 / chauffage / eau", y);
    y = bullet("Connexion Internet fibre optique par Wi-Fi ou c\u00e2ble RJ45", y);

    // A.2
    y += 3;
    y = subHeading("A.2 - Dur\u00e9es", y);
    y = boldLabel("Date de d\u00e9but du contrat (prise d'effet) : ", dateStr, y);
    y = boldLabel("Dur\u00e9e initiale et minimum du contrat : ", "6 MOIS", y);
    y = boldLabel("Pr\u00e9avis de r\u00e9siliation du contrat par le B\u00e9n\u00e9ficiaire : ", "1 MOIS", y);
    y = boldLabel("Pr\u00e9avis de r\u00e9siliation du contrat par le Prestataire : ", "0 jour", y);

    // A.3
    y += 3;
    y = subHeading("A.3 - Tarifs", y);
    y = boldLabel("Prix total des prestations : ", `${montantNum} \u20ac TTC (Hors participations \u00e9ventuelles lors d'\u00e9v\u00e9nements exceptionnels)`, y);
    const freqLabel = freq.value === "mensuel" ? "Pr\u00e9l\u00e8vement SEPA" :
                      freq.value === "trimestriel" ? "Virement trimestriel" :
                      freq.value === "semestriel" ? "Virement semestriel" :
                      "Virement annuel";
    y = boldLabel("Modalit\u00e9 de paiement : ", freqLabel, y);
    if (freq.mois > 1) {
      y = boldLabel("Montant par \u00e9ch\u00e9ance : ", `${montantPeriode} \u20ac TTC`, y);
    }

    y += 1;
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    const nb = "NB: Le Prestataire pourra faire \u00e9voluer le tarif des prestations \u00e0 tout moment apr\u00e8s la dur\u00e9e initiale et minimum du contrat. Le Prestataire devra notifier le B\u00e9n\u00e9ficiaire au moins 3 mois avant toute modification du Tarif. Cette notification pourra \u00eatre faite par email ou lettre recommand\u00e9e avec avis de r\u00e9ception.";
    const nbLines = doc.splitTextToSize(nb, cw);
    if (y + nbLines.length * 4 > 275) { doc.addPage(); y = 25; }
    doc.text(nbLines, mg, y);
    y += nbLines.length * 4 + 3;
    doc.setFont("helvetica", "normal");

    // A.4
    y += 2;
    y = subHeading("A.4 - Modalit\u00e9s de paiement", y);
    if (freq.value === "mensuel") {
      y = bullet("Paiement des adh\u00e9sions mensuelles par pr\u00e9l\u00e8vement SEPA du 1 au 5 du mois en cours.", y);
    } else {
      y = bullet(`R\u00e8glement par virement autoris\u00e9, exclusivement si ${freq.label.toLowerCase()} et prise d'effet \u00e0 date de signature du contrat.`, y);
    }
    y = bullet("Chaque mois entam\u00e9 est d\u00fb dans sa totalit\u00e9.", y);

    // A.5
    y += 2;
    y = subHeading("A.5 - Garanties", y);
    if (freq.value === "mensuel") {
      y = bullet("D\u00e9p\u00f4t de garantie : Un mois d'adh\u00e9sion pour les paiements mensuels.", y);
    } else {
      y = bullet(`D\u00e9p\u00f4t de garantie : Exon\u00e9ration pour un paiement ${freq.label.toLowerCase()}.`, y);
    }

    // A.6
    y += 2;
    y = subHeading("A.6 - \u00c9tat des lieux", y);
    y = para("Le B\u00e9n\u00e9ficiaire est tenu de respecter l'ensemble du site et d'\u00eatre soigneux avec les mat\u00e9riels mis \u00e0 sa disposition. En cas de manquement le B\u00e9n\u00e9ficiaire pourrait se voir redevable du montant de remise en \u00e9tat ou du remplacement des mat\u00e9riels.", y);

    // A.7
    y += 2;
    y = subHeading("A.7 - Documents \u00e0 remettre", y);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    if (y > 270) { doc.addPage(); y = 25; }
    doc.text("Documents \u00e0 remettre \u00e0 L'H\u00e9bergeur :", mg, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    y = bullet("Kbis original de moins de 3 mois de la soci\u00e9t\u00e9", y);
    y = bullet("Copie identit\u00e9 du repr\u00e9sentant l\u00e9gal", y);

    // B. CONDITIONS GENERALES
    y += 5;
    if (y > 240) { doc.addPage(); y = 25; }
    y = heading("B. CONDITIONS G\u00c9N\u00c9RALES", y);

    y = subHeading("B.1: Objet", y);
    y = para("Le Contrat de prestation de services a pour objet la fourniture de plusieurs prestations d'ordre logistique et bureautique, outre l'acc\u00e8s \u00e0 des services. Le pr\u00e9sent contrat est l'\u00e9quivalent commercial d'un contrat d'h\u00e9bergement h\u00f4telier. L'ensemble de l'espace demeure en la possession et sous le contr\u00f4le du Prestataire. Le b\u00e9n\u00e9ficiaire prend acte du fait que le Contrat ne constitue pas une tenance, un bail emphyt\u00e9otique ni ne conf\u00e8re aucun droit de propri\u00e9t\u00e9 en sa faveur sur le ou les espaces.", y);
    y = para("L'adresse de l'Espace ne pourra en aucun cas \u00eatre utilis\u00e9e comme si\u00e8ge social, comme \u00e9tablissement secondaire ou comme lieu principal d'activit\u00e9 du B\u00e9n\u00e9ficiaire.", y);

    y += 2;
    y = subHeading("B.2: Prestations", y);
    y = para("Le Prestataire s'engage, au profit du B\u00e9n\u00e9ficiaire, les Prestations \u00e9num\u00e9r\u00e9es dans les conditions particuli\u00e8res compos\u00e9es de l'acc\u00e8s \u00e0 un ou plusieurs Espaces ainsi que de Prestations de services.", y);

    y += 2;
    y = subHeading("B.2.1 Acc\u00e8s \u00e0 l'Espace", y);
    y = para("Aux termes du Contrat, le B\u00e9n\u00e9ficiaire b\u00e9n\u00e9ficie d'acc\u00e8s \u00e0 l'Espace ayant un usage exclusif d'espace de travail et de r\u00e9seautage li\u00e9 \u00e0 son activit\u00e9, la r\u00e9ception de client\u00e8le se fera dans les espaces d\u00e9di\u00e9s non accessibles aux Mandataires IAD. Aucun autre usage qu'un usage d'espace de travail ne pourra \u00eatre tol\u00e9r\u00e9, \u00e9tant pr\u00e9cis\u00e9 que toute violation de cette stipulation entra\u00eenera automatiquement la r\u00e9siliation du Contrat.", y);

    y += 2;
    y = subHeading("B.3: Obligations des parties", y);
    doc.setFont("helvetica", "bold"); doc.setFontSize(10);
    if (y > 270) { doc.addPage(); y = 25; }
    doc.text("B.3.1 Obligations du Prestataire", mg, y); y += 6;
    doc.setFont("helvetica", "normal");
    y = para("Durant la dur\u00e9e d'ex\u00e9cution du Contrat, le Prestataire s'engage \u00e0 fournir au B\u00e9n\u00e9ficiaire les prestations des services list\u00e9s dans les Conditions Particuli\u00e8res. Le prestataire n'est pas responsable des probl\u00e8mes techniques et du temps de r\u00e9paration d'un appareil ou autre.", y);

    doc.setFont("helvetica", "bold"); doc.setFontSize(10);
    if (y > 270) { doc.addPage(); y = 25; }
    doc.text("B.3.2 Obligations du B\u00e9n\u00e9ficiaire", mg, y); y += 6;
    doc.setFont("helvetica", "normal");
    y = para("Durant l'ex\u00e9cution du Contrat, le B\u00e9n\u00e9ficiaire s'engage \u00e0:", y);
    y = bullet("Ne jamais utiliser l'adresse de l'Espace comme si\u00e8ge social ou \u00e9tablissement;", y);
    y = bullet("Tenir inform\u00e9 le Prestataire de toute modification concernant son activit\u00e9;", y);
    y = bullet("D\u00e9clarer tout changement relatif \u00e0 sa forme juridique et son objet;", y);
    y = bullet("Contracter une assurance multirisque bureau couvrant son acc\u00e8s aux Espaces;", y);

    y += 2;
    y = subHeading("B.5: Dur\u00e9e", y);
    y = para("Le Contrat est consenti pour une dur\u00e9e minimale comme d\u00e9fini dans les Conditions Particuli\u00e8res.", y);

    y += 2;
    y = subHeading("B.6: R\u00e9siliation", y);
    y = para("Le pr\u00e9sent Contrat pourra \u00eatre r\u00e9sili\u00e9, \u00e0 l'issue de la dur\u00e9e minimale du Contrat, \u00e0 tout moment par l'une ou l'autre des parties par lettre recommand\u00e9e avec avis de r\u00e9ception (ou par email avec r\u00e9ponse accusant r\u00e9ception) et moyennant un pr\u00e9avis minimum comme pr\u00e9vu dans les Conditions Particuli\u00e8res.", y);

    y += 2;
    y = subHeading("B.7: Tarifs des Prestations", y);
    y = para("Les Prestations vis\u00e9es dans les Conditions Particuli\u00e8res sont fournies moyennant des frais mensuels de la somme d\u00e9termin\u00e9e dans les Conditions Particuli\u00e8res. Le Prix correspondant \u00e0 la fourniture des Prestations est payable mensuellement par virement au plus tard le 5 de chaque mois en comptant ou annuellement.", y);

    y += 2;
    y = subHeading("B.8: Sous-location ou acc\u00e8s \u00e0 l'espace", y);
    y = para("Sauf autorisation exceptionnelle mentionn\u00e9e dans les conditions particuli\u00e8res ou par avenant \u00e0 ce pr\u00e9sent Contrat, Le B\u00e9n\u00e9ficiaire n'aura en aucun cas le droit de sous-louer, donner acc\u00e8s l'Espace \u00e0 un tiers ou de pr\u00eater les cl\u00e9s, hors prestations permises par le pr\u00e9sent Contrat.", y);

    y += 2;
    y = subHeading("B.9: Assurance", y);
    y = para("Le B\u00e9n\u00e9ficiaire est responsable du mat\u00e9riel qu'il entrepose dans son espace. Il est vivement conseill\u00e9 au B\u00e9n\u00e9ficiaire de s'assurer pour son activit\u00e9 professionnelle (assurance responsabilit\u00e9 civile professionnelle) et pour les espaces qu'il occupe (assurance multirisque bureaux).", y);

    y += 2;
    y = subHeading("B.10: Confidentialit\u00e9", y);
    y = para("Les Parties s'engagent \u00e0 traiter comme confidentielles toutes informations qu'elles seraient amen\u00e9es \u00e0 obtenir dans le cadre de ce Contrat.", y);

    y += 2;
    y = subHeading("B.11: Responsabilit\u00e9 des Parties", y);
    y = para("Dans la limite maximale admise par le droit fran\u00e7ais, le Prestataire d\u00e9cline toute responsabilit\u00e9 \u00e0 l'\u00e9gard du B\u00e9n\u00e9ficiaire en raison de la perte ou d'un dommage subi par le Client en relation avec le pr\u00e9sent Contrat, avec les Prestations, le ou les Espaces, \u00e0 moins que la perte ou le dommage ne r\u00e9sulte d'un acte intentionnel ou d'une n\u00e9gligence du Prestataire.", y);

    y += 2;
    y = subHeading("Article 13: Attribution de juridiction", y);
    y = para("Tout litige pouvant survenir entre les Parties \u00e0 l'occasion de l'ex\u00e9cution du pr\u00e9sent contrat devra \u00eatre port\u00e9 devant le Tribunal de commerce de RENNES.", y);

    y += 2;
    y = subHeading("Article 14: \u00c9lection de domicile", y);
    y = para("Pour l'ex\u00e9cution des pr\u00e9sentes et signification de tous actes les Parties \u00e9lisent domicile en leurs si\u00e8ges sociaux respectifs.", y);

    // Signatures
    y += 8;
    if (y > 240) { doc.addPage(); y = 25; }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Fait \u00e0 Rennes, le ${todayStr}.`, mg, y);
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
    doc.text(`Pour Le B\u00e9n\u00e9ficiaire, ${name.trim()}`, mg + colW + 3, y + 7);
    y += 12;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("(Repr\u00e9sent\u00e9e par M. Gianni SCHIARITI)", mg + 3, y);
    doc.text(`(Repr\u00e9sent\u00e9e par M. ${representant.trim()})`, mg + colW + 3, y);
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
        <h2 className="text-xl font-bold text-zinc-900 mb-2">Partenaire cr\u00e9\u00e9</h2>
        <p className="text-zinc-500 mb-2">{createdPartner.name} a \u00e9t\u00e9 ajout\u00e9 et le contrat est pr\u00eat.</p>
        <p className="text-zinc-400 text-sm mb-6">Un compte de connexion a \u00e9t\u00e9 cr\u00e9\u00e9 avec l&apos;email {contactEmail}.</p>
        <div className="flex flex-col gap-3 items-center">
          <button onClick={downloadPdf} className="px-6 py-3 bg-zinc-900 text-white rounded-xl text-sm font-semibold hover:bg-zinc-800 inline-flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            T\u00e9l\u00e9charger le contrat PDF
          </button>
          <button onClick={onBack} className="text-sm text-zinc-400 hover:text-zinc-600">Retour \u00e0 la liste</button>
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
        <h2 className="text-xl font-bold text-zinc-900 mb-2">Partenaire cr\u00e9\u00e9</h2>
        <p className="text-zinc-500 mb-6">{createdPartner.name} a \u00e9t\u00e9 ajout\u00e9 avec succ\u00e8s.</p>
        <div className="flex flex-col gap-3 items-center">
          <button onClick={generateContract} disabled={loading} className="px-6 py-3 bg-zinc-900 text-white rounded-xl text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50 inline-flex items-center gap-2">
            {loading ? (
              <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>G\u00e9n\u00e9ration\u2026</>
            ) : (
              <><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>G\u00e9n\u00e9rer le contrat PDF</>
            )}
          </button>
          <button onClick={onBack} className="text-sm text-zinc-400 hover:text-zinc-600">Retour \u00e0 la liste</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <button onClick={onBack} className="mb-6 inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-600 transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
        Retour \u00e0 la liste
      </button>

      <h1 className="text-2xl font-bold text-zinc-900 mb-8">Ajouter un partenaire</h1>

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-8">
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-zinc-800">Informations de la soci\u00e9t\u00e9</h2>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Nom de la soci\u00e9t\u00e9 *</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex : ARROW Conseil & Formation" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" required />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Forme juridique</label>
              <input type="text" value={formeJuridique} onChange={(e) => setFormeJuridique(e.target.value)} placeholder="SASU, SAS, SARL\u2026" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Capital social (\u20ac)</label>
              <input type="text" value={capitalSocial} onChange={(e) => setCapitalSocial(e.target.value)} placeholder="4 000,00" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Adresse du si\u00e8ge social</label>
            <input type="text" value={adresse} onChange={(e) => setAdresse(e.target.value)} placeholder="1 place Delorme 44000 Nantes" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">RCS - Ville</label>
              <input type="text" value={rcsVille} onChange={(e) => setRcsVille(e.target.value)} placeholder="Nantes" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">RCS - Num\u00e9ro</label>
              <input type="text" value={rcsNumero} onChange={(e) => setRcsNumero(e.target.value)} placeholder="848 670 857" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Cat\u00e9gorie</label>
              <input type="text" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Diagnostic, Courtier\u2026" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Secteur</label>
              <input type="text" value={sector} onChange={(e) => setSector(e.target.value)} placeholder="Rennes, Bretagne\u2026" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-zinc-800">Repr\u00e9sentant l\u00e9gal & contact</h2>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Nom du repr\u00e9sentant *</label>
            <input type="text" value={representant} onChange={(e) => setRepresentant(e.target.value)} placeholder="Vincent Pr\u00e9vot" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" required />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Email de connexion *</label>
              <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="contact@exemple.fr" className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" required />
              <p className="text-xs text-zinc-400 mt-1">Un compte sera cr\u00e9\u00e9 avec cet email</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">T\u00e9l\u00e9phone</label>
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
                  <span className="text-2xl font-bold text-zinc-900">{m} \u20ac</span>
                  <span className="block text-sm text-zinc-500 mt-1">par mois</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-3">Fr\u00e9quence de paiement</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {FREQUENCES.map((f) => (
                <button key={f.value} type="button" onClick={() => setFrequence(f.value)} className={`p-4 rounded-xl border-2 text-center transition-all ${frequence === f.value ? "border-zinc-900 bg-zinc-50" : "border-zinc-200 hover:border-zinc-300"}`}>
                  <span className="text-base font-bold text-zinc-900">{f.label}</span>
                  <span className="block text-sm text-zinc-500 mt-1">{montantNum * f.mois} \u20ac / {f.value === "mensuel" ? "mois" : f.value === "trimestriel" ? "trim." : f.value === "semestriel" ? "sem." : "an"}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Date de d\u00e9but du contrat</label>
            <input type="date" value={dateDebut} onChange={(e) => setDateDebut(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
          </div>
        </div>

        <div className="p-4 bg-zinc-50 rounded-xl space-y-1">
          <p className="text-sm font-medium text-zinc-700">R\u00e9capitulatif</p>
          <p className="text-sm text-zinc-600">
            {name.trim() || "\u2026"} {formeJuridique.trim() ? `(${formeJuridique.trim()})` : ""} {representant.trim() ? `\u2014 repr. par ${representant.trim()}` : ""}
          </p>
          <p className="text-sm text-zinc-600">
            {montantNum} \u20ac / mois \u2014 paiement {freq.label.toLowerCase()} ({montantPeriode} \u20ac / {freq.value === "mensuel" ? "mois" : freq.value === "trimestriel" ? "trimestre" : freq.value === "semestriel" ? "semestre" : "an"})
          </p>
          <p className="text-sm text-zinc-600">D\u00e9but du contrat : {new Date(dateDebut).toLocaleDateString("fr-FR")}</p>
          {contactEmail.trim() && <p className="text-sm text-zinc-500">Compte de connexion : {contactEmail.trim()}</p>}
        </div>

        {error && <div className="p-3 bg-red-50 text-red-700 rounded-xl text-sm">{error}</div>}

        <button type="submit" disabled={loading || !name.trim() || !representant.trim() || !contactEmail.trim()} className="w-full py-3 bg-zinc-900 text-white rounded-xl text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50 transition-colors">
          {loading ? "Cr\u00e9ation en cours\u2026" : "Cr\u00e9er le partenaire"}
        </button>
      </form>
    </div>
  );
}
