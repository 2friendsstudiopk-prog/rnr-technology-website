export interface NavLink {
  label: string;
  href: string;
  description?: string;
}

export interface NavColumn {
  title: string;
  links: NavLink[];
}

export interface NavMenu {
  label: string;
  href: string;
  columns: NavColumn[];
  callout?: {
    eyebrow: string;
    title: string;
    body: string;
    href: string;
    cta: string;
  };
}

const typeHref = (category: string, type: string) =>
  `/categories/${category}?type=${encodeURIComponent(type)}`;

export const PRIMARY_NAV: NavMenu[] = [
  {
    label: "Products",
    href: "/products",
    columns: [
      {
        title: "Shop by category",
        links: [
          { label: "Laptops & Computers", href: "/categories/laptops-computers" },
          { label: "Desktops & Workstations", href: "/categories/desktop-pcs" },
          { label: "Monitors & Displays", href: "/categories/monitors-displays" },
          { label: "Accessories", href: "/categories/computer-accessories" },
          { label: "Software & Licensing", href: "/categories/software-licensing" },
        ],
      },
      {
        title: "Infrastructure",
        links: [
          { label: "Rack Servers", href: typeHref("servers-workstations", "Rack Servers") },
          { label: "Switches", href: typeHref("networking-equipment", "Switches") },
          { label: "Wireless", href: typeHref("networking-equipment", "Wireless") },
          { label: "Enterprise Storage", href: "/categories/storage-solutions" },
          { label: "Data Center Equipment", href: "/categories/data-center-equipment" },
        ],
      },
      {
        title: "Compute & components",
        links: [
          { label: "Processors & CPUs", href: "/categories/processors-cpus" },
          { label: "GPUs & Graphics", href: "/categories/gpus-graphics" },
          { label: "Memory & RAM", href: "/categories/memory-ram" },
          { label: "Components & Peripherals", href: "/categories/components-peripherals" },
          { label: "Enterprise Hardware", href: "/categories/enterprise-hardware" },
        ],
      },
    ],
    callout: {
      eyebrow: "New to RNR Technology?",
      title: "One account for the whole stack",
      body: "Consolidate endpoints, infrastructure and licensing into a single trade account.",
      href: "/register",
      cta: "Open a trade account",
    },
  },
  {
    label: "Categories",
    href: "/categories",
    columns: [
      {
        title: "Workplace",
        links: [
          { label: "Laptops & Computers", href: "/categories/laptops-computers" },
          { label: "Desktop PCs", href: "/categories/desktop-pcs" },
          { label: "Monitors & Displays", href: "/categories/monitors-displays" },
          { label: "Computer Accessories", href: "/categories/computer-accessories" },
        ],
      },
      {
        title: "Infrastructure",
        links: [
          { label: "Servers & Workstations", href: "/categories/servers-workstations" },
          { label: "Networking Equipment", href: "/categories/networking-equipment" },
          { label: "Storage Solutions", href: "/categories/storage-solutions" },
          { label: "Data Center Equipment", href: "/categories/data-center-equipment" },
          { label: "Enterprise Hardware", href: "/categories/enterprise-hardware" },
        ],
      },
      {
        title: "Compute & software",
        links: [
          { label: "Processors & CPUs", href: "/categories/processors-cpus" },
          { label: "GPUs & Graphics", href: "/categories/gpus-graphics" },
          { label: "Memory & RAM", href: "/categories/memory-ram" },
          { label: "Components & Peripherals", href: "/categories/components-peripherals" },
          { label: "Software & Licensing", href: "/categories/software-licensing" },
        ],
      },
    ],
  },
  {
    label: "Brands",
    href: "/brands",
    columns: [
      {
        title: "Popular manufacturers",
        links: [
          { label: "Dell", href: "/brands/dell" },
          { label: "HP", href: "/brands/hp" },
          { label: "Lenovo", href: "/brands/lenovo" },
          { label: "Cisco", href: "/brands/cisco" },
        ],
      },
      {
        title: "Infrastructure & components",
        links: [
          { label: "HPE", href: "/brands/hpe" },
          { label: "Intel", href: "/brands/intel" },
          { label: "AMD", href: "/brands/amd" },
          { label: "NVIDIA", href: "/brands/nvidia" },
        ],
      },
      {
        title: "Workplace & power",
        links: [
          { label: "Samsung", href: "/brands/samsung" },
          { label: "Logitech", href: "/brands/logitech" },
          { label: "APC", href: "/brands/apc" },
          { label: "Microsoft", href: "/brands/microsoft" },
        ],
      },
    ],
  },
  {
    label: "Servers & Storage",
    href: "/categories/servers-workstations",
    columns: [
      {
        title: "Servers",
        links: [
          { label: "Rack servers", href: typeHref("servers-workstations", "Rack Servers") },
          { label: "Tower servers", href: typeHref("servers-workstations", "Tower Servers") },
          { label: "Server memory", href: "/categories/memory-ram" },
          { label: "Server processors", href: typeHref("processors-cpus", "Server CPUs") },
        ],
      },
      {
        title: "Storage & data",
        links: [
          { label: "Enterprise SSDs", href: typeHref("storage-solutions", "SSDs & Storage") },
          { label: "NAS & shared storage", href: typeHref("storage-solutions", "NAS & Shared Storage") },
          { label: "Racks & enclosures", href: typeHref("data-center-equipment", "Racks & Enclosures") },
          { label: "UPS & power", href: typeHref("enterprise-hardware", "UPS & Power") },
        ],
      },
      {
        title: "Top infrastructure brands",
        links: [
          { label: "Dell PowerEdge", href: "/brands/dell" },
          { label: "HPE ProLiant", href: "/brands/hpe" },
          { label: "Lenovo ThinkSystem", href: "/brands/lenovo" },
          { label: "APC by Schneider Electric", href: "/brands/apc" },
        ],
      },
    ],
  },
  {
    label: "LTO Tapes & Data Storage",
    href: "/categories/lto-tape-storage",
    columns: [
      {
        title: "By generation",
        links: [
          { label: "LTO-7 cartridges", href: "/products?category=lto-tape-storage&generation=LTO-7" },
          { label: "LTO-8 cartridges", href: "/products?category=lto-tape-storage&generation=LTO-8" },
          { label: "LTO-9 cartridges", href: "/products?category=lto-tape-storage&generation=LTO-9" },
          { label: "LTO-10 cartridges", href: "/products?category=lto-tape-storage&generation=LTO-10" },
          { label: "All generations", href: "/categories/lto-tape-storage" },
        ],
      },
      {
        title: "Manufacturers",
        links: [
          { label: "HPE LTO tapes", href: "/products?category=lto-tape-storage&brand=hpe" },
          { label: "IBM LTO tapes", href: "/products?category=lto-tape-storage&brand=ibm" },
          { label: "Quantum LTO tapes", href: "/products?category=lto-tape-storage&brand=quantum" },
          { label: "Fujifilm LTO tapes", href: "/products?category=lto-tape-storage&brand=fujifilm" },
        ],
      },
      {
        title: "Tape media desk",
        links: [
          { label: "LTO Ultrium cartridges", href: "/categories/lto-tape-storage" },
          { label: "Part-number lookup", href: "/products?q=LTO" },
          { label: "Bulk & pack quantities", href: "/quote" },
          { label: "Ask a tape specialist", href: "/contact" },
        ],
      },
    ],
  },
  {
    label: "Networking",
    href: "/categories/networking-equipment",
    columns: [
      {
        title: "Switching",
        links: [
          { label: "Cisco Catalyst", href: "/products?q=Catalyst" },
          { label: "Cisco Business", href: "/products?q=Cisco+Business" },
          { label: "TP-Link Omada", href: "/products?q=Omada" },
          { label: "All switches", href: typeHref("networking-equipment", "Switches") },
        ],
      },
      {
        title: "Wireless & routing",
        links: [
          { label: "Access points", href: typeHref("networking-equipment", "Wireless") },
          { label: "Routers", href: typeHref("networking-equipment", "Routers") },
          { label: "Cloud-managed networking", href: "/products?q=Meraki" },
        ],
      },
      {
        title: "Solutions",
        links: [
          { label: "Campus & branch", href: "/contact" },
          { label: "SMB networking", href: "/products?q=TP-Link" },
          { label: "Data-centre fabrics", href: "/contact" },
        ],
      },
    ],
  },
  {
    label: "Computers & Laptops",
    href: "/categories/laptops-computers",
    columns: [
      {
        title: "Laptops",
        links: [
          { label: "Business laptops", href: typeHref("laptops-computers", "Business Laptops") },
          { label: "Mobile workstations", href: typeHref("laptops-computers", "Mobile Workstations") },
          { label: "Tablets & detachables", href: typeHref("laptops-computers", "Tablets & Detachables") },
        ],
      },
      {
        title: "Desktops",
        links: [
          { label: "Small form factor", href: "/categories/desktop-pcs" },
          { label: "Micro & tiny PCs", href: typeHref("desktop-pcs", "Micro & Tiny PCs") },
          { label: "Workstations", href: typeHref("desktop-pcs", "Workstations") },
        ],
      },
      {
        title: "Displays & accessories",
        links: [
          { label: "Business monitors", href: "/categories/monitors-displays" },
          { label: "Docking stations", href: typeHref("computer-accessories", "Docking Stations") },
          { label: "Keyboards & mice", href: typeHref("computer-accessories", "Input Devices") },
        ],
      },
    ],
  },
  {
    label: "Components",
    href: "/categories/components-peripherals",
    columns: [
      {
        title: "Compute",
        links: [
          { label: "Processors & CPUs", href: "/categories/processors-cpus" },
          { label: "GPUs & graphics", href: "/categories/gpus-graphics" },
          { label: "Memory & RAM", href: "/categories/memory-ram" },
        ],
      },
      {
        title: "Storage & expansion",
        links: [
          { label: "SSDs", href: typeHref("components-peripherals", "SSDs") },
          { label: "Adapters & transceivers", href: typeHref("components-peripherals", "Adapters & Transceivers") },
          { label: "Motherboards", href: typeHref("components-peripherals", "Motherboards") },
        ],
      },
      {
        title: "Software",
        links: [
          { label: "Operating systems", href: "/categories/software-licensing" },
          { label: "Productivity & security", href: "/products?q=Microsoft+365" },
          { label: "Server licensing", href: "/products?q=Windows+Server" },
        ],
      },
    ],
  },
  {
    label: "Software",
    href: "/categories/software-licensing",
    columns: [
      {
        title: "Microsoft licensing",
        links: [
          { label: "Microsoft 365", href: "/products?q=Microsoft+365" },
          { label: "Windows 11 Pro", href: "/products?q=Windows+11" },
          { label: "Windows Server", href: "/products?q=Windows+Server" },
        ],
      },
      {
        title: "How licensing works",
        links: [
          { label: "Licence-only orders", href: "/categories/software-licensing" },
          { label: "Hardware + licence bundles", href: "/quote" },
          { label: "Ask a licensing specialist", href: "/contact" },
        ],
      },
    ],
  },
  {
    label: "Accessories",
    href: "/categories/computer-accessories",
    columns: [
      {
        title: "Workplace accessories",
        links: [
          { label: "Docking stations", href: typeHref("computer-accessories", "Docking Stations") },
          { label: "Keyboards & mice", href: typeHref("computer-accessories", "Input Devices") },
          { label: "Audio & video", href: typeHref("computer-accessories", "Audio & Video") },
        ],
      },
      {
        title: "Infrastructure accessories",
        links: [
          { label: "Cables & transceivers", href: typeHref("components-peripherals", "Adapters & Transceivers") },
          { label: "Racks & mounting", href: typeHref("data-center-equipment", "Racks & Enclosures") },
          { label: "Power distribution", href: "/categories/enterprise-hardware" },
        ],
      },
    ],
  },
  {
    label: "Contact Us",
    href: "/contact",
    columns: [],
  },
];

export const FOOTER_SHOP: NavLink[] = [
  { label: "All products", href: "/products" },
  { label: "Laptops & computers", href: "/categories/laptops-computers" },
  { label: "Servers & storage", href: "/categories/servers-workstations" },
  { label: "Networking", href: "/categories/networking-equipment" },
  { label: "Components", href: "/categories/components-peripherals" },
  { label: "Software & licensing", href: "/categories/software-licensing" },
];
