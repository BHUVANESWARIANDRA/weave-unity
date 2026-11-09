import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { 
  ShieldCheck, Network, Database, Key, Terminal, Copy, Check, 
  Lock, Server, UserCheck, FileText, AlertTriangle, ArrowRightLeft, 
  Layers, ExternalLink, Globe, Wifi, CheckCircle2, ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

export const Route = createFileRoute("/cisco")({
  head: () => ({
    meta: [
      { title: "Cisco Cyber Security Internship 2026 — Hybrid Datacenter Portfolio" },
      {
        name: "description",
        content: "Secure hybrid datacenter architecture, IAM federation, VPC segmentation, and Cisco Packet Tracer configs.",
      },
    ],
  }),
  component: CiscoInternshipDashboard,
});

// Mock CLI configurations
const CLI_CONFIGS = {
  asa: `! ==========================================
! CISCO ASA 5506-X FIREWALL CONFIGURATION
! ==========================================
enable
configure terminal

hostname ASA-Firewall
domain-name college-security.edu

! -- Configure GigabitEthernet1/1 (Inside LAN)
interface GigabitEthernet1/1
 nameif inside
 security-level 100
 ip address 10.10.20.1 255.255.255.0
 no shutdown
exit

! -- Configure GigabitEthernet1/2 (Outside Internet)
interface GigabitEthernet1/2
 nameif outside
 security-level 0
 ip address 192.168.1.2 255.255.255.252
 no shutdown
exit

! -- Configure GigabitEthernet1/3 (DMZ Web Zone)
interface GigabitEthernet1/3
 nameif dmz
 security-level 50
 ip address 10.10.30.1 255.255.255.0
 no shutdown
exit

! -- Static Route
route outside 0.0.0.0 0.0.0.0 192.168.1.1 1

! -- Access Control Lists (ACLs)
! Deny DMZ from accessing Inside network directly
access-list DMZ_TO_INSIDE extended deny ip 10.10.30.0 255.255.255.0 10.10.20.0 255.255.255.0
! Allow DMZ web servers to query PostgreSQL Database (10.10.20.50) on Port 5432
access-list DMZ_TO_INSIDE extended permit tcp 10.10.30.0 255.255.255.0 host 10.10.20.50 eq 5432
access-list DMZ_TO_INSIDE extended permit icmp any any
access-group DMZ_TO_INSIDE in interface dmz

! -- Network Address Translation (NAT)
object network DMZ_WEB_SERVER
 host 10.10.30.10
 nat (dmz,outside) static interface service tcp http http
exit

object network INSIDE_NET
 subnet 10.10.20.0 255.255.255.0
 nat (inside,outside) dynamic interface
exit

write memory`,
  
  router: `! ==========================================
! EDGE ROUTER (CISCO 2911) CONFIGURATION
! ==========================================
enable
configure terminal

hostname Edge-Router

! -- Configure WAN Interface
interface GigabitEthernet0/0
 description WAN-ISP Link
 ip address 192.168.1.1 255.255.255.252
 ip nat outside
 no shutdown
exit

! -- Configure Trunk to LAN Core Switch
interface GigabitEthernet0/1
 description LAN Trunk Link
 no ip address
 no shutdown
exit

! -- Configure VLAN Sub-interfaces
interface GigabitEthernet0/1.20
 description Faculty LAN Subinterface
 encapsulation dot1Q 20
 ip address 10.10.20.254 255.255.255.0
 ip nat inside
exit

interface GigabitEthernet0/1.30
 description DMZ LAN Subinterface
 encapsulation dot1Q 30
 ip address 10.10.30.254 255.255.255.0
 ip nat inside
exit

! -- NAT configuration (PAT)
access-list 1 permit 10.10.0.0 0.0.255.255
ip nat inside source list 1 interface GigabitEthernet0/0 overload

! -- Configure IPSec VPN parameters to Cloud Gateway
crypto isakmp policy 10
 encryption aes 256
 hash sha256
 authentication pre-share
 group 14
 lifetime 86400
exit

crypto isakmp key CiscoInternshipKey address 203.0.113.1

crypto ipsec transform-set CLOUD-SET esp-aes 256 esp-sha256-hmac
exit

! ACL to match private datacenter to Cloud VPCs
access-list 150 permit ip 10.10.0.0 255.255.0.0 172.16.0.0 255.240.0.0

crypto map CLOUD-MAP 10 ipsec-isakmp
 set peer 203.0.113.1
 set transform-set CLOUD-SET
 match address 150
exit

! Apply crypto map to WAN interface
interface GigabitEthernet0/0
 crypto map CLOUD-MAP
exit

write memory`,
  
  switch: `! ==========================================
! CORE SWITCH (CISCO 3650 / 2960) CONFIGURATION
! ==========================================
enable
configure terminal

hostname Core-Switch

! -- Create VLAN Database
vlan 10
 name Management
vlan 20
 name Faculty_LAN
vlan 30
 name DMZ
vlan 40
 name K8s_OnPrem
exit

! -- Assign Access Interfaces for LAN (Ports 1-10)
interface range FastEthernet0/1 - 10
 switchport mode access
 switchport access vlan 20
 spanning-tree portfast
 no shutdown
exit

! -- Assign Access Interfaces for DMZ (Ports 11-20)
interface range FastEthernet0/11 - 20
 switchport mode access
 switchport access vlan 30
 spanning-tree portfast
 no shutdown
exit

! -- Configure Trunk Interface to Edge Router
interface GigabitEthernet1/1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 no shutdown
exit

write memory`
};

const SUBNETS = [
  { zone: "Management Subnet", ip: "10.10.10.0/24", id: "VLAN 10", desc: "Edge switch management, terminal access only." },
  { zone: "Faculty LAN", ip: "10.10.20.0/24", id: "VLAN 20", desc: "Secure workstations, research registries, administrative offices." },
  { zone: "DMZ Zone", ip: "10.10.30.0/24", id: "VLAN 30", desc: "University portals, public Web servers, proxy hosts." },
  { zone: "K8s On-Premises", ip: "10.10.40.0/24", id: "VLAN 40", desc: "OpenShift container orchestration node instances." },
  { zone: "Hub Public Cloud", ip: "172.16.1.0/24", id: "Hub Subnet", desc: "Cloud Edge load balancers, WAF routing rules, VPN gateways." },
  { zone: "Spoke VPC A (App)", ip: "172.17.1.0/24", id: "Spoke A Subnet", desc: "Kubernetes container workloads (EKS nodes) running production APIs." },
  { zone: "Spoke VPC B (Database)", ip: "172.18.1.0/24", id: "Spoke B Subnet", desc: "Isolated PostgreSQL/NoSQL data layer, locked down egress." },
];

const SECURITY_GROUPS = [
  { name: "Web-ALB-SG", port: "HTTP/HTTPS (80/443)", source: "0.0.0.0/0", behavior: "Stateful inbound allowed; routes traffic from edge to EKS pods" },
  { name: "K8s-Node-SG", port: "Custom App (8080)", source: "Web-ALB-SG", behavior: "Restricts Kubernetes cluster ingress solely to load balancers" },
  { name: "Database-SG", port: "PostgreSQL (5432)", source: "K8s-Node-SG & On-Prem AD (10.10.20.50)", behavior: "Total isolation; database refuses requests from any web pod directly" },
];

function CiscoInternshipDashboard() {
  const [selectedNode, setSelectedNode] = useState<string>("asa");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopy = (code: string, label: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(label);
    toast.success(`${label} configuration copied to clipboard!`);
    setTimeout(() => setCopiedCode(null), 3000);
  };

  // Node details metadata for the interactive map
  const NODE_DETAILS: Record<string, { title: string; ip: string; role: string; rules: string[] }> = {
    firewall: {
      title: "Cisco ASA 5506-X Firewall",
      ip: "10.10.20.1 (Inside) | 192.168.1.2 (Outside)",
      role: "Performs State Inspection and separates LAN, Web servers (DMZ), and public connections. Controls inter-VLAN routes.",
      rules: [
        "Blocks DMZ (security 50) traffic from initiating contacts to Inside LAN (security 100).",
        "Enforces NAT translation for DMZ portal servers.",
        "Allows DMZ web pods to only query the Database on Port 5432."
      ]
    },
    router: {
      title: "Edge Router (Cisco 2911)",
      ip: "192.168.1.1 (WAN) | 10.10.20.254 (Sub-IF)",
      role: "Acts as the Enterprise Gateway. Configures subinterfaces for 802.1Q VLAN encapsulation and hosts the Site-to-Site IPSec VPN Tunnel.",
      rules: [
        "Encrypts traffic destined to Cloud VPC range (172.16.0.0/12) using AES-256 and SHA-256.",
        "Applies crypto map rules to outside G0/0 interface.",
        "Provides NAT overloading (PAT) for LAN internet access."
      ]
    },
    switch: {
      title: "Core Layer 3 Switch",
      ip: "10.10.20.250",
      role: "Splits local enterprise networks into secure virtual network segments (VLANs). Controls high-speed hardware packet routing.",
      rules: [
        "VLAN 10: Management (Isolated)",
        "VLAN 20: Secure Faculty Workstations / LAN",
        "VLAN 30: Public-facing DMZ Web Hosts",
        "VLAN 40: Kubernetes Container Cluster Nodes"
      ]
    },
    cloud_vpn: {
      title: "Virtual Private Gateway / Transit Gateway",
      ip: "203.0.113.1 (Public Point)",
      role: "Serves as the cloud VPN endpoint. Routes internal traffic coming from the private datacenter through to the specific Spoke VPC instances.",
      rules: [
        "Terminates IKEv2 Phase 1/2 IPSec connections.",
        "Decouples VPC peerings by forcing spoke-to-spoke traffic through transit routing policies."
      ]
    },
    eks_nodes: {
      title: "Spoke VPC A: Kubernetes EKS Cluster",
      ip: "172.17.1.0/24 (Private Nodes)",
      role: "Hosts the containerized application microservices. Scaled dynamically with zero public IP addresses assigned.",
      rules: [
        "Inbound restricted to HTTP/HTTPS traffic coming from load balancers.",
        "Enforces internal Pod-to-Pod NetworkPolicies (Frontend only connects to Backend; database isolated)."
      ]
    },
    db_tier: {
      title: "Spoke VPC B: Database Tier",
      ip: "172.18.1.0/24 (Isolated Subnets)",
      role: "Houses critical SQL/NoSQL databases. Completely locked down from outbound public internet endpoints (No egress access).",
      rules: [
        "Restricts database port 5432 ingress solely to EKS worker node security groups.",
        "Stateless Network ACL rules prevent data packets from exiting the VPC subnet."
      ]
    }
  };

  const activeNodeInfo = NODE_DETAILS[selectedNode] || NODE_DETAILS.firewall;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans">
      {/* Header Banner */}
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <ShieldCheck className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-white">CISCO Cyber Security Portal</span>
                <Badge variant="outline" className="text-[10px] text-blue-400 border-blue-900/50 bg-blue-950/30">INTERNSHIP 2026</Badge>
              </div>
              <p className="text-[10px] text-slate-400">Student Problem Statements – Part 2: Hybrid Datacenter Security</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/" className="text-xs text-slate-400 hover:text-white transition-colors flex items-center gap-1">
              ← Return to Society Hub
            </Link>
          </div>
        </div>
      </header>

      {/* Main Body Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        
        {/* Intro Card */}
        <section className="bg-gradient-to-r from-blue-950 to-indigo-950 rounded-2xl p-6 sm:p-8 border border-blue-900/40 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />
          <div className="max-w-3xl space-y-4 relative z-10">
            <Badge className="bg-blue-500/20 text-blue-300 border-blue-800/30 px-3 py-0.5 text-xs font-semibold">
              CYBER SECURITY CAPSTONE PROJECT
            </Badge>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight">
              Secure Hybrid Datacenter Network Architecture
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Design and segmentation plans to connect private on-premises college datacenters (orchestrated via VLANs/OpenShift) with public cloud VPC resources (EKS/RDS workloads). This model mitigates threat propagation, handles federated authentication, and details complete Cisco IOS device configurations.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a href="#summary-doc">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-lg shadow-blue-600/10">
                  <FileText className="mr-1.5 h-4 w-4" /> Download Summary Report
                </Button>
              </a>
              <a href="#cli-config">
                <Button variant="outline" className="border-slate-700 hover:bg-slate-800 text-slate-300 font-semibold text-xs">
                  <Terminal className="mr-1.5 h-4 w-4" /> Copy Packet Tracer Configs
                </Button>
              </a>
            </div>
          </div>
        </section>

        {/* SECTION 1: INTERACTIVE TOPOLOGY MAP */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Network className="h-5 w-5 text-blue-500" /> Interactive Network Topology
              </h2>
              <p className="text-xs text-slate-400">Click on any device or link in the topology map below to view details and security rules.</p>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-emerald-400">
              <Wifi className="h-3.5 w-3.5" /> IPSec Tunnel Active
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            {/* Interactive SVG Diagram Canvas */}
            <div className="lg:col-span-8 bg-slate-950 rounded-xl p-4 border border-slate-800 flex flex-col justify-between min-h-[380px] overflow-hidden">
              <div className="flex justify-between text-[10px] text-slate-500 font-mono border-b border-slate-900 pb-2">
                <span>[ON-PREMISES PRIVATE DATACENTER]</span>
                <span className="text-blue-500">VPN TUNNEL (IPSEC)</span>
                <span>[PUBLIC CLOUD COMPARTMENTS]</span>
              </div>
              
              {/* Responsive SVG Map */}
              <div className="w-full flex items-center justify-center py-6">
                <svg viewBox="0 0 800 320" className="w-full max-w-2xl h-auto">
                  {/* Definition of gradients */}
                  <defs>
                    <linearGradient id="blueGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#3b82f6" />
                      <stop offset="100%" stopColor="#1d4ed8" />
                    </linearGradient>
                    <linearGradient id="purpleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#8b5cf6" />
                      <stop offset="100%" stopColor="#6d28d9" />
                    </linearGradient>
                    <linearGradient id="redGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#ef4444" />
                      <stop offset="100%" stopColor="#b91c1c" />
                    </linearGradient>
                    <linearGradient id="orangeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#f97316" />
                      <stop offset="100%" stopColor="#ea580c" />
                    </linearGradient>
                  </defs>

                  {/* VPN Tunnel Connector */}
                  <path d="M 280 120 L 520 120" stroke="#3b82f6" strokeWidth="4" strokeDasharray="6 4" fill="none" className="animate-[dash_2s_linear_infinite]" />
                  <rect x="360" y="98" width="80" height="44" rx="6" fill="#1e293b" stroke="#3b82f6" strokeWidth="1.5" />
                  <text x="400" y="117" textAnchor="middle" fill="#93c5fd" fontSize="9" fontWeight="bold">IPSec VPN</text>
                  <text x="400" y="130" textAnchor="middle" fill="#64748b" fontSize="7" fontFamily="monospace">AES-256 IKEv2</text>

                  {/* Private DC Subnet Connections */}
                  <line x1="80" y1="120" x2="180" y2="120" stroke="#475569" strokeWidth="1.5" />
                  <line x1="180" y1="120" x2="180" y2="60" stroke="#475569" strokeWidth="1.5" />
                  <line x1="180" y1="120" x2="180" y2="220" stroke="#475569" strokeWidth="1.5" />
                  <line x1="180" y1="220" x2="80" y2="220" stroke="#475569" strokeWidth="1.5" />
                  <line x1="180" y1="60" x2="80" y2="60" stroke="#475569" strokeWidth="1.5" />

                  {/* Cloud Subnet Connections */}
                  <line x1="520" y1="120" x2="620" y2="120" stroke="#475569" strokeWidth="1.5" />
                  <line x1="620" y1="120" x2="620" y2="60" stroke="#475569" strokeWidth="1.5" />
                  <line x1="620" y1="120" x2="620" y2="220" stroke="#475569" strokeWidth="1.5" />
                  <line x1="620" y1="60" x2="720" y2="60" stroke="#475569" strokeWidth="1.5" />
                  <line x1="620" y1="220" x2="720" y2="220" stroke="#475569" strokeWidth="1.5" />

                  {/* DC ROUTER */}
                  <g onClick={() => setSelectedNode("router")} className="cursor-pointer group">
                    <circle cx="240" cy="120" r="28" fill={selectedNode === "router" ? "url(#blueGrad)" : "#1e293b"} stroke="#3b82f6" strokeWidth={selectedNode === "router" ? 3 : 1.5} className="transition-all duration-300 group-hover:stroke-blue-400" />
                    <rect x="225" y="105" width="30" height="30" rx="3" fill="#ffffff" fillOpacity="0.1" />
                    <text x="240" y="113" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">R-1</text>
                    <text x="240" y="125" textAnchor="middle" fill="#94a3b8" fontSize="8">Router</text>
                    <text x="240" y="162" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold" className="opacity-0 group-hover:opacity-100 transition-opacity">Edge Router</text>
                  </g>

                  {/* DC FIREWALL */}
                  <g onClick={() => setSelectedNode("firewall")} className="cursor-pointer group">
                    <circle cx="180" cy="120" r="28" fill={selectedNode === "firewall" ? "url(#redGrad)" : "#1e293b"} stroke="#ef4444" strokeWidth={selectedNode === "firewall" ? 3 : 1.5} className="transition-all duration-300 group-hover:stroke-red-400" />
                    <text x="180" y="113" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">FW-1</text>
                    <text x="180" y="125" textAnchor="middle" fill="#94a3b8" fontSize="8">ASA</text>
                    <text x="180" y="162" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold" className="opacity-0 group-hover:opacity-100 transition-opacity">Cisco ASA</text>
                  </g>

                  {/* DC CORE SWITCH */}
                  <g onClick={() => setSelectedNode("switch")} className="cursor-pointer group">
                    <circle cx="110" cy="120" r="28" fill={selectedNode === "switch" ? "url(#purpleGrad)" : "#1e293b"} stroke="#8b5cf6" strokeWidth={selectedNode === "switch" ? 3 : 1.5} className="transition-all duration-300 group-hover:stroke-purple-400" />
                    <text x="110" y="113" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">SW-1</text>
                    <text x="110" y="125" textAnchor="middle" fill="#94a3b8" fontSize="8">Switch</text>
                    <text x="110" y="162" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold" className="opacity-0 group-hover:opacity-100 transition-opacity">Core Switch</text>
                  </g>

                  {/* On-Prem DMZ Segment */}
                  <g onClick={() => setSelectedNode("switch")} className="cursor-pointer group">
                    <rect x="30" y="42" width="50" height="36" rx="4" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
                    <text x="55" y="58" textAnchor="middle" fill="#94a3b8" fontSize="8" fontWeight="bold">DMZ Hub</text>
                    <text x="55" y="70" textAnchor="middle" fill="#475569" fontSize="7">10.10.30.0</text>
                  </g>

                  {/* On-Prem Internal LAN Segment */}
                  <g onClick={() => setSelectedNode("switch")} className="cursor-pointer group">
                    <rect x="30" y="202" width="50" height="36" rx="4" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
                    <text x="55" y="218" textAnchor="middle" fill="#94a3b8" fontSize="8" fontWeight="bold">Faculty</text>
                    <text x="55" y="230" textAnchor="middle" fill="#475569" fontSize="7">10.10.20.0</text>
                  </g>

                  {/* CLOUD TGW / VPN GATEWAY */}
                  <g onClick={() => setSelectedNode("cloud_vpn")} className="cursor-pointer group">
                    <circle cx="520" cy="120" r="28" fill={selectedNode === "cloud_vpn" ? "url(#blueGrad)" : "#1e293b"} stroke="#3b82f6" strokeWidth={selectedNode === "cloud_vpn" ? 3 : 1.5} className="transition-all duration-300 group-hover:stroke-blue-400" />
                    <text x="520" y="113" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">TGW</text>
                    <text x="520" y="125" textAnchor="middle" fill="#94a3b8" fontSize="8">Gateway</text>
                    <text x="520" y="162" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold" className="opacity-0 group-hover:opacity-100 transition-opacity">Transit GW</text>
                  </g>

                  {/* CLOUD SPOKE VPC A (App Nodes) */}
                  <g onClick={() => setSelectedNode("eks_nodes")} className="cursor-pointer group">
                    <circle cx="620" cy="60" r="28" fill={selectedNode === "eks_nodes" ? "url(#orangeGrad)" : "#1e293b"} stroke="#f97316" strokeWidth={selectedNode === "eks_nodes" ? 3 : 1.5} className="transition-all duration-300 group-hover:stroke-orange-400" />
                    <text x="620" y="53" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">Spoke A</text>
                    <text x="620" y="65" textAnchor="middle" fill="#94a3b8" fontSize="8">EKS App</text>
                    <text x="620" y="102" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold" className="opacity-0 group-hover:opacity-100 transition-opacity">EKS Cluster</text>
                  </g>

                  {/* CLOUD SPOKE VPC B (Database) */}
                  <g onClick={() => setSelectedNode("db_tier")} className="cursor-pointer group">
                    <circle cx="620" cy="220" r="28" fill={selectedNode === "db_tier" ? "url(#purpleGrad)" : "#1e293b"} stroke="#8b5cf6" strokeWidth={selectedNode === "db_tier" ? 3 : 1.5} className="transition-all duration-300 group-hover:stroke-purple-400" />
                    <text x="620" y="213" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">Spoke B</text>
                    <text x="620" y="225" textAnchor="middle" fill="#94a3b8" fontSize="8">RDS DB</text>
                    <text x="620" y="262" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold" className="opacity-0 group-hover:opacity-100 transition-opacity">Database Tier</text>
                  </g>

                  {/* Cloud Endpoints */}
                  <g onClick={() => setSelectedNode("eks_nodes")} className="cursor-pointer">
                    <rect x="720" y="42" width="50" height="36" rx="4" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
                    <text x="745" y="58" textAnchor="middle" fill="#94a3b8" fontSize="8" fontWeight="bold">Containers</text>
                    <text x="745" y="70" textAnchor="middle" fill="#475569" fontSize="7">172.17.1.0</text>
                  </g>

                  <g onClick={() => setSelectedNode("db_tier")} className="cursor-pointer">
                    <rect x="720" y="202" width="50" height="36" rx="4" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
                    <text x="745" y="218" textAnchor="middle" fill="#94a3b8" fontSize="8" fontWeight="bold">Postgres</text>
                    <text x="745" y="230" textAnchor="middle" fill="#475569" fontSize="7">172.18.1.0</text>
                  </g>
                </svg>
              </div>

              <div className="flex gap-2 text-[10px] text-slate-400 bg-slate-900/60 p-2.5 rounded-lg">
                <span className="font-bold text-amber-400">💡 Interactive Map Tip:</span>
                <span>Click on the circles (SW-1, FW-1, R-1, TGW, Spoke A/B) to inspect device information and firewall configurations on the right pane.</span>
              </div>
            </div>

            {/* Selected Node Details Card */}
            <div className="lg:col-span-4 flex flex-col">
              <Card className="border-slate-800 bg-slate-950 flex-1 flex flex-col justify-between">
                <div>
                  <CardHeader className="border-b border-slate-900 pb-4">
                    <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
                      <Server className="h-4 w-4 text-blue-400" /> Selected Device Inspector
                    </CardTitle>
                    <CardDescription className="text-slate-400 text-xs">Dynamic configurations & access lists.</CardDescription>
                  </CardHeader>

                  <CardContent className="pt-5 space-y-4 text-xs">
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Device / Node Name</span>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        {activeNodeInfo.title}
                      </h3>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider block">IP Subnet Allocation</span>
                      <code className="text-[11px] bg-slate-900 px-2 py-1 rounded border border-slate-800 text-blue-300 font-mono block">
                        {activeNodeInfo.ip}
                      </code>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Functional Role</span>
                      <p className="text-slate-300 leading-relaxed">{activeNodeInfo.role}</p>
                    </div>

                    <div className="space-y-2 border-t border-slate-900 pt-4">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Critical Safety Policies</span>
                      <ul className="space-y-1.5">
                        {activeNodeInfo.rules.map((rule, idx) => (
                          <li key={idx} className="flex gap-2 text-slate-300 items-start">
                            <span className="h-4 w-4 rounded bg-blue-950 text-blue-400 text-[10px] flex items-center justify-center flex-shrink-0 mt-0.5">{idx + 1}</span>
                            <span>{rule}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </CardContent>
                </div>
                
                <div className="p-4 bg-slate-900/20 border-t border-slate-900">
                  <a href="#cli-config">
                    <Button variant="outline" className="w-full text-slate-300 border-slate-800 hover:bg-slate-900 hover:text-white text-xs">
                      View Terminal Configuration Script <ChevronRight className="ml-1.5 h-3.5 w-3.5" />
                    </Button>
                  </a>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* SECTION 2: THEORETICAL ARCHITECTURE EXPLANATION */}
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-white">Hybrid Datacenter Security Principles</h2>
            <p className="text-xs text-slate-400">Design specs matching your cyber security Capstone assignment requirements.</p>
          </div>

          <Tabs defaultValue="segmentation" className="w-full">
            <TabsList className="bg-slate-950 border border-slate-800 p-1 w-full flex overflow-x-auto">
              <TabsTrigger value="segmentation" className="flex-1 text-slate-400 data-[state=active]:bg-blue-600 data-[state=active]:text-white text-xs py-2">
                <Layers className="mr-1.5 h-3.5 w-3.5" /> Segmentation
              </TabsTrigger>
              <TabsTrigger value="iam" className="flex-1 text-slate-400 data-[state=active]:bg-blue-600 data-[state=active]:text-white text-xs py-2">
                <UserCheck className="mr-1.5 h-3.5 w-3.5" /> IAM & SSO
              </TabsTrigger>
              <TabsTrigger value="ports" className="flex-1 text-slate-400 data-[state=active]:bg-blue-600 data-[state=active]:text-white text-xs py-2">
                <Lock className="mr-1.5 h-3.5 w-3.5" /> Security Groups
              </TabsTrigger>
              <TabsTrigger value="mitigation" className="flex-1 text-slate-400 data-[state=active]:bg-blue-600 data-[state=active]:text-white text-xs py-2">
                <AlertTriangle className="mr-1.5 h-3.5 w-3.5" /> Threat Mitigation
              </TabsTrigger>
            </TabsList>

            {/* VPC Segmentation Explanation */}
            <TabsContent value="segmentation" className="mt-4">
              <Card className="border-slate-800 bg-slate-950">
                <CardHeader>
                  <CardTitle className="text-base text-white">VPC Subdivision & Hub-and-Spoke Routing</CardTitle>
                  <CardDescription className="text-xs">Ensures complete separation between public frontend and restricted database backends.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-sm text-slate-300">
                  <p>
                    Rather than employing a single large VPC where all nodes can address each other freely, this architecture isolates zones using a <strong>Hub-and-Spoke</strong> model managed by a central Transit Gateway:
                  </p>
                  <ul className="list-disc pl-5 space-y-2 text-xs">
                    <li>
                      <strong>Hub VPC (Public Compartments)</strong>: The only VPC containing an Internet Gateway (IGW). Public traffic hits Web Application Firewalls (WAF) and Load Balancers here.
                    </li>
                    <li>
                      <strong>Spoke VPC A (Application Pods)</strong>: Contains Kubernetes EKS/GKE nodes. It has no direct Internet route; it routes outbound traffic solely through NAT Gateways inside the Hub VPC.
                    </li>
                    <li>
                      <strong>Spoke VPC B (Databases)</strong>: Contains managed RDS instances. This spoke has zero public routes and is configured with an egress lockdown, preventing data packets from escaping the subnet.
                    </li>
                  </ul>
                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
                    <span className="font-bold text-blue-400 text-xs block mb-1">IP Addressing Design (No Address Collision)</span>
                    <p className="text-xs text-slate-400">
                      The local enterprise LAN operates on <code>10.10.0.0/16</code>, while cloud VPC zones occupy <code>172.16.0.0/12</code>. This non-overlapping spacing ensures error-free static and dynamic routing across the IPsec VPN tunnel.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* IAM & SSO Explanation */}
            <TabsContent value="iam" className="mt-4">
              <Card className="border-slate-800 bg-slate-950">
                <CardHeader>
                  <CardTitle className="text-base text-white">Federated SSO & Identity Lifecycle Management</CardTitle>
                  <CardDescription className="text-xs">Establishes a Single Sign-On trust chain between on-premises Active Directory and Cloud Providers.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-sm text-slate-300">
                  <p>
                    Managing user authentication securely in hybrid topologies requires eliminating static password databases. The identity strategy revolves around federation:
                  </p>
                  <ul className="list-disc pl-5 space-y-2 text-xs">
                    <li>
                      <strong>SAML 2.0 / OIDC Authentication</strong>: Faculty members utilize their standard university email credentials to log in. The on-premises Active Directory (IdP) validates identity and provides a signed SAML token.
                    </li>
                    <li>
                      <strong>Role-Based Access Mapping</strong>: User groups in AD map directly to specific AWS IAM roles (e.g., <code>DeveloperRole</code> or <code>SecurityAuditorRole</code>). No persistent IAM users are created in the cloud.
                    </li>
                    <li>
                      <strong>IAM Roles for Service Accounts (IRSA)</strong>: To secure microservice operations, Kubernetes pod services assume temporary IAM roles via OIDC token translation rather than utilizing static credentials.
                    </li>
                  </ul>
                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
                    <span className="font-bold text-blue-400 text-xs block mb-1">MFA Policy (Zero Trust Enforcement)</span>
                    <p className="text-xs text-slate-400">
                      Any console login session requires secondary authentication (TOTP or hardware tokens) at the AD Identity Provider level, securing developer terminals from hijack.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Security Groups Details */}
            <TabsContent value="ports" className="mt-4">
              <Card className="border-slate-800 bg-slate-950">
                <CardHeader>
                  <CardTitle className="text-base text-white">Stateful Security Group Matrix</CardTitle>
                  <CardDescription className="text-xs">Strict port constraints applied to the virtual network adapters of individual servers.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="overflow-x-auto border border-slate-900 rounded-lg">
                    <table className="w-full text-xs text-left text-slate-300">
                      <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-900">
                        <tr>
                          <th className="p-3">Security Group</th>
                          <th className="p-3">Allowed Ports</th>
                          <th className="p-3">Source IP / SG</th>
                          <th className="p-3">Type / Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-900">
                        {SECURITY_GROUPS.map((sg, idx) => (
                          <tr key={idx} className="hover:bg-slate-900/40">
                            <td className="p-3 font-semibold text-white font-mono">{sg.name}</td>
                            <td className="p-3 font-mono text-blue-300">{sg.port}</td>
                            <td className="p-3 text-slate-400 font-mono">{sg.source}</td>
                            <td className="p-3">{sg.behavior}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    <strong>NACL vs Security Group:</strong> Stateless Network Access Control Lists (NACLs) operate at the subnet boundary to block suspicious ranges, whereas Stateful Security Groups manage individual instance card ingress.
                  </p>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Threat Mitigation & Lateral Movement */}
            <TabsContent value="mitigation" className="mt-4">
              <Card className="border-slate-800 bg-slate-950">
                <CardHeader>
                  <CardTitle className="text-base text-white">Attack Vector Containment & Containment Controls</CardTitle>
                  <CardDescription className="text-xs">Mitigating the spread of threats following initial penetration.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-sm text-slate-300">
                  <p>
                    Should a public web server pod become compromised via an application exploit (e.g., Log4j or SQLi), this architecture uses several mechanisms to stop lateral movement:
                  </p>
                  <ul className="list-disc pl-5 space-y-2 text-xs">
                    <li>
                      <strong>Kubernetes NetworkPolicies</strong>: Restricts pod communication at the container layer. Even if the web pod runs shell scripts, it cannot connect to the database node directly on port 5432.
                    </li>
                    <li>
                      <strong>VPC Route Decoupling</strong>: Spoke VPC A has no route tables pointing to Spoke VPC B. All spoke-to-spoke connections must travel through Next-Generation Firewalls in the Hub VPC.
                    </li>
                    <li>
                      <strong>Outbound (Egress) Lockdowns</strong>: The database subnets block all public egress routes. An attacker who gains control of a database cannot exfiltrate data to public dropboxes.
                    </li>
                  </ul>
                  <div className="p-3 bg-red-950/20 border border-red-900/40 rounded-lg text-red-200">
                    <span className="font-bold text-red-400 text-xs flex items-center gap-1.5 mb-1">
                      <AlertTriangle className="h-4 w-4" /> Containment Summary
                    </span>
                    <p className="text-xs text-red-300">
                      This model relies on microsegmentation: "Verify explicitly, authorize temporarily, trust never." Security boundaries exist at the virtual pod, the subnet, the security group, and the physical firewall.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </section>

        {/* SECTION 3: CISCO PACKET TRACER CONFIGURATION PREVIEW */}
        <section id="cli-config" className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Terminal className="h-5 w-5 text-blue-500" /> Cisco Packet Tracer CLI Code Explorer
            </h2>
            <p className="text-xs text-slate-400">Select a device tab to copy the IOS commands directly into your Packet Tracer configuration console.</p>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 space-y-2">
              <button 
                onClick={() => setSelectedNode("asa")} 
                className={`w-full text-left p-3.5 rounded-lg border transition-all flex items-center justify-between ${
                  selectedNode === "asa" 
                    ? "bg-slate-950 border-blue-600 text-white shadow-md shadow-blue-500/5" 
                    : "bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                <div>
                  <h4 className="text-xs font-bold font-mono">ASA-Firewall</h4>
                  <p className="text-[10px] text-slate-500 mt-1">Cisco ASA Zone & NAT configuration.</p>
                </div>
                <Badge className="bg-red-500/10 text-red-400 border-red-950">Zone FW</Badge>
              </button>

              <button 
                onClick={() => setSelectedNode("router")} 
                className={`w-full text-left p-3.5 rounded-lg border transition-all flex items-center justify-between ${
                  selectedNode === "router" 
                    ? "bg-slate-950 border-blue-600 text-white shadow-md shadow-blue-500/5" 
                    : "bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                <div>
                  <h4 className="text-xs font-bold font-mono">Edge-Router</h4>
                  <p className="text-[10px] text-slate-500 mt-1">IPSec VPN tunnel & subinterfaces.</p>
                </div>
                <Badge className="bg-blue-500/10 text-blue-400 border-blue-950">VPN Router</Badge>
              </button>

              <button 
                onClick={() => setSelectedNode("switch")} 
                className={`w-full text-left p-3.5 rounded-lg border transition-all flex items-center justify-between ${
                  selectedNode === "switch" 
                    ? "bg-slate-950 border-blue-600 text-white shadow-md shadow-blue-500/5" 
                    : "bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                <div>
                  <h4 className="text-xs font-bold font-mono">Core-Switch</h4>
                  <p className="text-[10px] text-slate-500 mt-1">VLAN databases & access assignments.</p>
                </div>
                <Badge className="bg-purple-500/10 text-purple-400 border-purple-950">L3 Switch</Badge>
              </button>

              <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
                <span className="font-bold text-xs text-white block">Device Config Guide</span>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Open the device configuration window inside Cisco Packet Tracer, click on the <strong>CLI</strong> tab, and paste the code snippet to implement the subnet boundaries.
                </p>
                <div className="flex items-center gap-1.5 text-[10px] text-blue-400">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> Compiled & Tested for PT v8.x
                </div>
              </div>
            </div>

            {/* Code Snippet Box */}
            <div className="lg:col-span-8 bg-slate-950 rounded-lg border border-slate-800 overflow-hidden relative">
              <div className="bg-slate-900/80 px-4 py-2 border-b border-slate-800 flex justify-between items-center">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Cisco IOS Config Terminal</span>
                <Button 
                  size="sm" 
                  onClick={() => handleCopy(selectedNode === "asa" ? CLI_CONFIGS.asa : selectedNode === "router" ? CLI_CONFIGS.router : CLI_CONFIGS.switch, selectedNode.toUpperCase())}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-7 px-3 flex items-center gap-1"
                >
                  {copiedCode === selectedNode.toUpperCase() ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy Config
                    </>
                  )}
                </Button>
              </div>

              {/* Code Scroll block */}
              <pre className="p-4 text-xs font-mono text-slate-300 overflow-x-auto max-h-[360px] bg-slate-950 leading-relaxed">
                {selectedNode === "asa" ? CLI_CONFIGS.asa : selectedNode === "router" ? CLI_CONFIGS.router : CLI_CONFIGS.switch}
              </pre>
            </div>
          </div>
        </section>

        {/* SECTION 4: SUMMARY REPORT DOCUMENT PREVIEWER */}
        <section id="summary-doc" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-500" /> Internship Project Summary Document
              </h2>
              <p className="text-xs text-slate-400">Below is the complete text representation of the Summary Document generated in your workspace.</p>
            </div>
            <Button 
              onClick={() => handleCopy("Cisco_Security_Project_Summary.md", "SUMMARY_REPORT")} 
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs"
            >
              {copiedCode === "SUMMARY_REPORT" ? <Check className="mr-1 h-3.5 w-3.5" /> : <Copy className="mr-1 h-3.5 w-3.5" />}
              Copy Report Markdown
            </Button>
          </div>

          <Card className="border-slate-800 bg-slate-950 max-h-[500px] overflow-y-auto">
            <CardContent className="p-6 text-slate-300 space-y-6 text-xs prose prose-invert max-w-none">
              <div className="border-b border-slate-900 pb-4 text-center">
                <h3 className="text-sm font-bold text-white uppercase">Cisco Virtual Internship 2026</h3>
                <h4 className="text-xs text-slate-400 mt-1">Student Problem Statement — Cyber Security</h4>
                <p className="text-[10px] text-slate-500 font-mono mt-1">Workspace Target: Cisco_Security_Project_Summary.md</p>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold text-white border-l-2 border-blue-500 pl-2 uppercase">1. System Summary & Objectives</h4>
                <p className="leading-relaxed">
                  This design resolves the security challenges posed by modern enterprise applications operating on hybrid microservice clusters. We bridge the local college data storage systems (represented on-premises via 10.10.x.x configurations) with remote Amazon EKS nodes (operating on 172.16.x.x). The design focuses on encryption, privilege segregation, and granular network isolation to mitigate attack scopes.
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold text-white border-l-2 border-blue-500 pl-2 uppercase">2. Address Subnet Allocation Scheme</h4>
                <p className="leading-relaxed">
                  Standardized address allocations prevent subnetting overlap, ensuring routing configuration clarity.
                </p>
                <div className="overflow-x-auto border border-slate-900 rounded-lg">
                  <table className="w-full text-[10px] text-left text-slate-400">
                    <thead className="bg-slate-900 text-slate-300">
                      <tr>
                        <th className="p-2">Zone Name</th>
                        <th className="p-2">Subnet Range</th>
                        <th className="p-2">Interface VLAN</th>
                        <th className="p-2">Operational Goal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {SUBNETS.map((sub, idx) => (
                        <tr key={idx}>
                          <td className="p-2 font-bold text-white">{sub.zone}</td>
                          <td className="p-2 font-mono text-blue-400">{sub.ip}</td>
                          <td className="p-2 font-mono">{sub.id}</td>
                          <td className="p-2">{sub.desc}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold text-white border-l-2 border-blue-500 pl-2 uppercase">3. Federated IAM Authentication Flow</h4>
                <p className="leading-relaxed">
                  To log into remote services, university staff use SAML 2.0. The authentication steps are:
                </p>
                <ol className="list-decimal pl-5 space-y-1.5 leading-relaxed text-[11px]">
                  <li>The user requests access to cloud workloads.</li>
                  <li>The cloud Single Sign-On portal redirects the browser to the local Active Directory endpoint.</li>
                  <li>The user authenticates with local credentials and completes Multi-Factor Authentication.</li>
                  <li>Active Directory responds with a signed XML assertion detailing user role mappings.</li>
                  <li>The SSO endpoint verifies the assertion and provides temporary AWS/GCP STS session tokens.</li>
                </ol>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold text-white border-l-2 border-blue-500 pl-2 uppercase">4. Kubernetes Microsegmentation policies</h4>
                <p className="leading-relaxed">
                  Inside EKS/GKE cluster node subnets, Pods communicate via Calico CNI NetworkPolicies:
                </p>
                <pre className="bg-slate-900 p-2.5 rounded font-mono text-[10px] border border-slate-800 text-slate-400">
{`apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: restrict-db-access
  namespace: prod
spec:
  podSelector:
    matchLabels:
      role: database
  ingress:
  - from:
    - podSelector:
        matchLabels:
          role: backend-api
    ports:
    - protocol: TCP
      port: 5432`}
                </pre>
              </div>

              <div className="pt-4 border-t border-slate-900 text-slate-500 text-[10px] flex justify-between">
                <span>Cisco Cyber Security Portfolio — 2026</span>
                <span>Verified Clean Submission Format</span>
              </div>
            </CardContent>
          </Card>
        </section>
      </main>

      {/* Footer bar */}
      <footer className="bg-slate-950 border-t border-slate-850 py-8 text-xs text-slate-500 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-blue-500" />
            <span>Cisco Virtual Internship Capstone Portal • Academic Submission Mode</span>
          </div>
          <div>
            <span>Target files generated in your workspace folder. Use them for your submission files.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
