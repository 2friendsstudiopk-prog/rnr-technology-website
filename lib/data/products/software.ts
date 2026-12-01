import type { SeedProduct } from "../types";

/**
 * Software and licensing range. Licences are quoted with the same account
 * controls as hardware; no licence keys or pricing are exposed publicly.
 */
export const SOFTWARE_PRODUCTS: SeedProduct[] = [
  {
    slug: "microsoft-365-business-premium",
    sku: "NX-MS-365BP1",
    name: "Microsoft 365 Business Premium — 1 User Annual",
    brand: "microsoft",
    category: "software-licensing",
    model: "Microsoft 365 Business Premium (NCE annual)",
    shortSpecs: "1 user · annual commitment · Teams, Exchange, Intune, Defender",
    description:
      "A single-user annual subscription that combines productivity apps with device management and email security. It is designed for smaller organisations that need business-grade identity, endpoint protection and collaboration without separate point products.",
    features: [
      "Desktop and web versions of Word, Excel, PowerPoint and Outlook",
      "Microsoft Teams, Exchange Online and SharePoint Online",
      "Intune device management and Defender for Business",
      "Entra ID identity controls with multifactor authentication",
    ],
    specs: [
      ["Licensing", "Model", "Per user, annual commitment"],
      ["Term", "Included", "12 months"],
      ["Deployment", "Tenant", "Microsoft 365 admin center"],
      ["Services", "Included", "Exchange, SharePoint, Teams, Intune, Defender"],
      ["Support", "Channel", "Microsoft partner support"],
      ["Eligibility", "Market", "USA and UK commercial organisations"],
    ],
    warranty: "Microsoft licence terms apply",
    availability: "in_stock",
    stock: 250,
    price: 264,
    ageDays: 2,
  },
  {
    slug: "microsoft-windows-11-pro-upgrade",
    sku: "NX-MS-W11PRO",
    name: "Microsoft Windows 11 Pro Upgrade Licence",
    brand: "microsoft",
    category: "software-licensing",
    model: "FQC-10529",
    shortSpecs: "1 PC · perpetual licence · upgrade from Windows 10 Pro",
    description:
      "A perpetual upgrade licence for commercial PCs moving from Windows 10 Pro to Windows 11 Pro. It adds BitLocker management, Remote Desktop host, Hyper-V and domain join controls required in managed business environments.",
    features: [
      "Per-device perpetual upgrade licence",
      "BitLocker drive encryption and device encryption",
      "Remote Desktop host and Hyper-V",
      "Domain join, group policy and Windows Update for Business",
    ],
    specs: [
      ["Licensing", "Model", "Per device, perpetual"],
      ["Edition", "Target", "Windows 11 Pro"],
      ["Upgrade", "From", "Windows 10 Pro"],
      ["Activation", "Method", "Digital licence or product key"],
      ["Management", "Tools", "Group Policy, Intune, Windows Update for Business"],
      ["Delivery", "Format", "Electronic licence"],
    ],
    warranty: "Microsoft licence terms apply",
    availability: "in_stock",
    stock: 400,
    price: 199,
    ageDays: 5,
  },
  {
    slug: "microsoft-windows-server-2022-standard",
    sku: "NX-MS-WS22STD",
    name: "Microsoft Windows Server 2022 Standard — 16 Core",
    brand: "microsoft",
    category: "software-licensing",
    model: "P73-08328",
    shortSpecs: "16 cores · 2 OSEs · Standard edition · perpetual server licence",
    description:
      "A perpetual server licence for departmental workloads, branch infrastructure and virtualisation hosts. Standard edition covers two operating-system environments per licence and includes the core security and hybrid-cloud features required for managed server estates.",
    features: [
      "Two operating-system environments per 16-core licence",
      "Secured-core server capabilities and virtualization-based security",
      "Storage Replica and Storage Spaces Direct support",
      "Hybrid management through Azure Arc and Windows Admin Center",
    ],
    specs: [
      ["Licensing", "Model", "Per core, perpetual"],
      ["Core pack", "Included", "16 cores"],
      ["Edition", "Target", "Windows Server 2022 Standard"],
      ["Virtualisation", "Entitlement", "2 OSEs per licence"],
      ["Management", "Tools", "Windows Admin Center, Azure Arc"],
      ["Delivery", "Format", "Electronic licence"],
    ],
    warranty: "Microsoft licence terms apply",
    availability: "in_stock",
    stock: 60,
    price: 1069,
    ageDays: 7,
  },
];
