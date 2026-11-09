import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { QrCode, Printer, Download, Activity } from "lucide-react";
import { useLanguage } from "@/context/language-context";

interface WorkOrderQrDialogProps {
  order: {
    id: string;
    order_no: string;
    product: string;
    quantity: number;
    stage?: string | null;
    weavers?: { full_name: string } | null;
  } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const WorkOrderQrDialog: React.FC<WorkOrderQrDialogProps> = ({ order, open, onOpenChange }) => {
  const { t, language } = useLanguage();
  if (!order) return null;

  const qrDataUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
    `WEAVETRACK-WO:${order.order_no}:${order.id}`
  )}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm p-6 text-center bg-white rounded-2xl border-2 border-blue-100 shadow-2xl">
        <DialogHeader className="space-y-2 flex flex-col items-center">
          <Badge className="bg-blue-700 text-white font-mono text-xs">{order.order_no}</Badge>
          <DialogTitle className="text-xl font-extrabold text-slate-900">{order.product}</DialogTitle>
        </DialogHeader>

        <div className="py-4 flex flex-col items-center justify-center space-y-3">
          <div className="p-3 bg-slate-50 border-2 border-slate-200 rounded-2xl shadow-inner">
            <img src={qrDataUrl} alt={`QR Code for ${order.order_no}`} className="h-40 w-40 object-contain rounded" />
          </div>

          <div className="text-xs text-slate-600 space-y-1">
            <div>{t("roleWeaver")}: <span className="font-bold text-slate-900">{order.weavers?.full_name || "—"}</span></div>
            <div>Quantity: <span className="font-bold text-slate-900">{order.quantity} Pcs</span></div>
            <div className="capitalize">{language === "te" ? "ప్రస్తుత దశ" : "Stage"}: <span className="font-bold text-blue-700">{(order.stage || "weaving").replace(/_/g, " ")}</span></div>
          </div>
        </div>

        <Button onClick={() => window.print()} variant="outline" className="w-full font-bold text-xs gap-2 border-blue-200 text-blue-900">
          <Printer className="h-4 w-4" /> {language === "te" ? "QR కోడ్ ప్రింట్ చేయండి" : "Print Work Order Tag"}
        </Button>
      </DialogContent>
    </Dialog>
  );
};
