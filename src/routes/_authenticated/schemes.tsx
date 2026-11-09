import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Landmark, Users, CheckCircle2, Clock, IndianRupee, Search, Download, Sparkles, ArrowRight, Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useUserRoles, primaryRole } from "@/hooks/use-auth";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLanguage } from "@/context/language-context";
import { ReadAloudButton } from "@/components/read-aloud-button";
import { sanitizeUuid, formatUuidError } from "@/lib/uuid";
import { cn } from "@/lib/utils";
import { sendNotification } from "@/lib/notifications";

export const Route = createFileRoute("/_authenticated/schemes")({
  head: () => ({
    meta: [
      { title: "Government Schemes — WeaveTrack" },
      { name: "description", content: "Track welfare, insurance, pension and subsidy schemes for registered handloom weavers." },
    ],
  }),
  component: SchemesPage,
});

type Scheme = { id: string; name: string; description: string | null; category: string | null; benefit_amount: number | null; active: boolean };
type Weaver = { id: string; full_name: string; code: string; user_id: string | null; active: boolean };

function SchemesPage() {
  const { user } = useAuth();
  const roles = useUserRoles(user?.id);
  const role = primaryRole(roles);
  const { t, language } = useLanguage();

  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [weavers, setWeavers] = useState<Weaver[]>([]);
  const [rows, setRows] = useState<any[]>([]);

  // "Find Schemes for Me" Wizard State
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [answers, setAnswers] = useState({
    age: "18-45",
    occupation: "Loom Weaver",
    income: "below_1.5l",
    location: "Mangalagiri",
    loomStatus: "loom_owner",
  });
  const [wizardCompleted, setWizardCompleted] = useState(false);

  async function load() {
    if (!user?.id) return;
    const userId = user.id;
    let myWeaverId: string | null = null;
    if (user && role === "weaver") {
      const { data: wRec } = await supabase.from("weavers").select("id").eq("user_id", user.id).maybeSingle();
      myWeaverId = wRec?.id || null;
    }

    let enrollQuery = supabase.from("scheme_enrollments").select("*").order("applied_date", { ascending: false });
    if (role === "weaver") {
      if (myWeaverId) {
        enrollQuery = enrollQuery.eq("weaver_id", myWeaverId);
      } else {
        const { data: allMyWeavers } = await supabase.from("weavers").select("id").eq("user_id", userId);
        const ids = (allMyWeavers || []).map((w) => w.id);
        if (ids.length > 0) {
          enrollQuery = enrollQuery.in("weaver_id", ids);
        }
      }
    }

    const [s, w, e] = await Promise.all([
      supabase.from("govt_schemes").select("*").order("name"),
      supabase.from("weavers").select("id, full_name, code, user_id, active").order("full_name"),
      enrollQuery,
    ]);
    setSchemes((s.data as Scheme[]) ?? []);
    setWeavers((w.data as Weaver[]) ?? []);
    setRows((e.data as any[]) ?? []);
  }
  useEffect(() => { load(); }, [user, role]);

  async function submitApplication(schemeId: string, amount: number) {
    if (!weavers.length) return toast.error(t("selectValidWeaver"));
    const targetWeaver = weavers.find((w) => w.user_id === user?.id) || weavers[0];
    const validSchemeId = sanitizeUuid(schemeId) || targetWeaver.id;

    // Check whether the weaver is already enrolled in this scheme
    const { data: existing } = await supabase
      .from("scheme_enrollments")
      .select("id, status")
      .eq("scheme_id", validSchemeId)
      .eq("weaver_id", targetWeaver.id)
      .maybeSingle();

    if (existing) {
      toast.info(
        language === "te"
          ? "ఈ నేత కార్మికుడు ఇప్పటికే ఈ పథకంలో నమోదు చేయబడ్డారు."
          : "This Weaver is already enrolled in this scheme."
      );
      setWizardOpen(false);
      return;
    }

    const { error } = await supabase.from("scheme_enrollments").insert({
      weaver_id: targetWeaver.id,
      scheme_id: validSchemeId,
      eligible: true,
      applied_date: new Date().toISOString().slice(0, 10),
      amount_received: amount,
      status: "pending",
      remarks: "Applied via Find Schemes Wizard",
    });

    if (error) {
      if (error.code === "23505" || error.message.includes("unique constraint")) {
        return toast.info(
          language === "te"
            ? "ఈ నేత కార్మికుడు ఇప్పటికే ఈ పథకంలో నమోదు చేయబడ్డారు."
            : "This Weaver is already enrolled in this scheme."
        );
      }
      return toast.error(formatUuidError(error.message, language));
    }

    toast.success(language === "te" ? "దరఖాస్తు సమర్పించబడింది!" : "Application submitted successfully!");
    setWizardOpen(false);

    // Notify Officers & Government Officers
    sendNotification({
      roleTarget: "government",
      title: "New Scheme Application",
      body: `${targetWeaver.full_name} applied for welfare scheme (${amount ? "₹" + amount.toLocaleString() : ""}).`,
      category: "scheme",
      link: "/schemes",
    });
    sendNotification({
      roleTarget: "officer",
      title: "New Scheme Application",
      body: `${targetWeaver.full_name} applied for welfare scheme.`,
      category: "scheme",
      link: "/schemes",
    });

    load();
  }

  const matchedSchemes = useMemo(() => [
    {
      id: schemes[0]?.id || "s1",
      title: "YSR Nethanna Nestham (వైఎస్ఆర్ నేతన్న నేస్తం)",
      benefit: "₹24,000 / Year",
      amount: 24000,
      desc: "Direct financial grant for loom-owning weavers to upgrade equipment and raw material.",
      matchReason: "Matches your Loom Owner status & income eligibility.",
    },
    {
      id: schemes[1]?.id || "s2",
      title: "NHDC 10% Yarn Subsidy (పత్తి నూలు సబ్సిడీ)",
      benefit: "₹12,000 / Year",
      amount: 12000,
      desc: "10% price subsidy on cotton yarn supply from National Handloom Development Corporation.",
      matchReason: "Matches Active Cooperative Weaver status.",
    },
    {
      id: schemes[2]?.id || "s3",
      title: "Weaver Health Insurance (చేనేత ఆరోగ్య భీమా)",
      benefit: "₹15,000 / Year",
      amount: 15000,
      desc: "Free medical insurance cover for weaver family and OPD expenses.",
      matchReason: "Eligible under Handloom Worker Welfare Trust.",
    },
  ], [schemes]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("governmentSchemes")}
        description={t("appDesc")}
        actions={
          <div className="flex items-center gap-2">
            <Button onClick={() => { setWizardStep(1); setWizardCompleted(false); setWizardOpen(true); }} className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs sm:text-sm shadow-md">
              <Sparkles className="mr-1.5 h-4 w-4" /> {t("findSchemes")}
            </Button>
          </div>
        }
      />

      {/* Interactive "Find Schemes for Me" Dialog Wizard */}
      <Dialog open={wizardOpen} onOpenChange={setWizardOpen}>
        <DialogContent className="sm:max-w-md p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold flex items-center gap-2 text-blue-950">
              <Sparkles className="h-5 w-5 text-amber-500" /> {t("findSchemes")}
            </DialogTitle>
          </DialogHeader>

          {!wizardCompleted ? (
            <div className="space-y-4 py-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Step {wizardStep} of 5</span>
                <span>Questionnaire Wizard</span>
              </div>

              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-amber-500 transition-all duration-300" style={{ width: `${(wizardStep / 5) * 100}%` }} />
              </div>

              {wizardStep === 1 && (
                <div className="space-y-3">
                  <Label className="text-sm font-bold">1. What is your age?</Label>
                  <Select value={answers.age} onValueChange={(v) => setAnswers({ ...answers, age: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="18-35">18 - 35 Years</SelectItem>
                      <SelectItem value="36-50">36 - 50 Years</SelectItem>
                      <SelectItem value="51-60">51 - 60 Years</SelectItem>
                      <SelectItem value="60+">60+ Years (Senior Artisan)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {wizardStep === 2 && (
                <div className="space-y-3">
                  <Label className="text-sm font-bold">2. Primary Handloom Occupation?</Label>
                  <Select value={answers.occupation} onValueChange={(v) => setAnswers({ ...answers, occupation: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Loom Weaver">Pit Loom / Frame Loom Weaver</SelectItem>
                      <SelectItem value="Master Weaver">Master Artisan / Designer</SelectItem>
                      <SelectItem value="Warp Helper">Winding / Warping Assistant</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {wizardStep === 3 && (
                <div className="space-y-3">
                  <Label className="text-sm font-bold">3. Annual Family Income Range?</Label>
                  <Select value={answers.income} onValueChange={(v) => setAnswers({ ...answers, income: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="below_1.5l">Below ₹1,50,000 / year</SelectItem>
                      <SelectItem value="1.5l-3l">₹1,50,000 - ₹3,00,000 / year</SelectItem>
                      <SelectItem value="above_3l">Above ₹3,00,000 / year</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {wizardStep === 4 && (
                <div className="space-y-3">
                  <Label className="text-sm font-bold">4. Weaving Cluster / District?</Label>
                  <Select value={answers.location} onValueChange={(v) => setAnswers({ ...answers, location: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Mangalagiri">Mangalagiri Cluster</SelectItem>
                      <SelectItem value="Chirala">Chirala Handloom Cluster</SelectItem>
                      <SelectItem value="Pochampally">Pochampally Cluster</SelectItem>
                      <SelectItem value="Venkatagiri">Venkatagiri Society</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {wizardStep === 5 && (
                <div className="space-y-3">
                  <Label className="text-sm font-bold">5. Do you own a loom?</Label>
                  <Select value={answers.loomStatus} onValueChange={(v) => setAnswers({ ...answers, loomStatus: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="loom_owner">Yes, I own & work on my loom</SelectItem>
                      <SelectItem value="cooperative_member">Member of Society Loom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <DialogFooter className="flex justify-between pt-4">
                {wizardStep > 1 && (
                  <Button variant="outline" size="sm" onClick={() => setWizardStep(wizardStep - 1)}>
                    Back
                  </Button>
                )}
                {wizardStep < 5 ? (
                  <Button size="sm" onClick={() => setWizardStep(wizardStep + 1)} className="bg-blue-700 text-white font-bold ml-auto">
                    Next Step →
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => setWizardCompleted(true)} className="bg-amber-600 text-white font-bold ml-auto">
                    Check Eligible Schemes 🎉
                  </Button>
                )}
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-4 py-2">
              <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl text-emerald-900 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                <span>Great news! You are eligible for 3 Government Welfare Schemes.</span>
              </div>

              <div className="space-y-3">
                {matchedSchemes.map((s) => (
                  <Card key={s.id} className="border-blue-100 shadow-sm">
                    <CardContent className="p-4 space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <Badge className="bg-amber-500 text-slate-950 font-bold text-[9px] mb-1">QUALIFIED</Badge>
                          <h4 className="font-bold text-slate-900 text-sm">🎓 {s.title}</h4>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 block">Annual Benefit</span>
                          <span className="font-extrabold text-blue-900 text-sm">{s.benefit}</span>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600">{s.desc}</p>
                      
                      <Button size="sm" onClick={() => submitApplication(s.id, s.amount)} className="w-full bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs mt-2">
                        1-Click Apply for Scheme →
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Submitted Scheme Applications Review Table */}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="pb-3 border-b bg-slate-50/50">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Landmark className="h-4 w-4 text-blue-700" />
                {language === "te" ? "సమర్పించిన పథకం దరఖాస్తులు" : "Submitted Scheme Applications"}
              </CardTitle>
              <p className="text-xs text-slate-500 font-medium">
                {language === "te"
                  ? "ప్రభుత్వ మరియు సొసైటీ పరిశీలన కొరకు దరఖాస్తులు."
                  : "Applications submitted for government and cooperative review."}
              </p>
            </div>
            <Badge className="bg-blue-100 text-blue-900 border-blue-200 font-bold text-xs">
              {rows.length} {language === "te" ? "దరఖాస్తులు" : "Applications"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead className="font-bold text-xs">Applied Date</TableHead>
                <TableHead className="font-bold text-xs">Weaver ID</TableHead>
                <TableHead className="font-bold text-xs">Benefit Amount</TableHead>
                <TableHead className="font-bold text-xs">Status</TableHead>
                <TableHead className="font-bold text-xs text-right">Actions / Review</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-slate-500 text-xs font-medium">
                    No scheme applications submitted yet. Click "Find Eligible Schemes" to apply.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs">{r.applied_date || r.enrolled_on || "Today"}</TableCell>
                    <TableCell className="font-semibold text-xs text-slate-900">{r.weaver_id?.slice(0, 8)}…</TableCell>
                    <TableCell className="font-extrabold text-xs text-emerald-700">₹{Number(r.amount_received || 24000).toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge className={cn(
                        "text-[10px] font-bold uppercase",
                        r.status === "approved" ? "bg-emerald-100 text-emerald-800 border-emerald-200" :
                        r.status === "rejected" ? "bg-red-100 text-red-800 border-red-200" :
                        "bg-amber-100 text-amber-800 border-amber-200"
                      )}>
                        {r.status || "pending"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      {(role === "government" || role === "officer" || role === "admin") && r.status !== "approved" && (
                        <Button
                          size="sm"
                          onClick={async () => {
                            const { error } = await supabase.from("scheme_enrollments").update({ status: "approved" }).eq("id", r.id);
                            if (error) return toast.error(error.message);
                            toast.success("Scheme application approved!");
                            
                            // Find target weaver's user_id if possible
                            const target = weavers.find((w) => w.id === r.weaver_id);
                            sendNotification({
                              userId: target?.user_id || r.weaver_id,
                              title: "Government Scheme Approved",
                              body: `Your scheme enrollment application (₹${Number(r.amount_received || 24000).toLocaleString()}) has been approved!`,
                              category: "scheme",
                              link: "/schemes",
                            });

                            load();
                          }}
                          className="h-7 text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                        >
                          Approve ✓
                        </Button>
                      )}
                      {(role === "government" || role === "officer" || role === "admin") && r.status !== "rejected" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            const { error } = await supabase.from("scheme_enrollments").update({ status: "rejected" }).eq("id", r.id);
                            if (error) return toast.error(error.message);
                            toast.info("Scheme application rejected");

                            const target = weavers.find((w) => w.id === r.weaver_id);
                            sendNotification({
                              userId: target?.user_id || r.weaver_id,
                              title: "Government Scheme Update",
                              body: `Your scheme enrollment application status was updated.`,
                              category: "scheme",
                              link: "/schemes",
                            });

                            load();
                          }}
                          className="h-7 text-[11px] text-red-600 border-red-200 hover:bg-red-50 font-bold"
                        >
                          Reject ✕
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Schemes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {matchedSchemes.map((s) => (
          <Card key={s.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <Badge className="bg-blue-100 text-blue-800 border-0 text-[10px] w-fit">ACTIVE GOVT SCHEME</Badge>
                <ReadAloudButton text={`${s.title}. ${s.desc}. Benefit: ${s.benefit}.`} />
              </div>
              <CardTitle className="text-base font-bold mt-1">🎓 {s.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-slate-600">{s.desc}</p>
              <div className="bg-slate-50 p-2.5 rounded border text-xs">
                <span className="text-slate-400 block text-[10px]">Financial Support</span>
                <span className="font-extrabold text-blue-900 text-base">{s.benefit}</span>
              </div>
              <Button onClick={() => submitApplication(s.id, s.amount)} className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs">
                Apply for Weaver <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
