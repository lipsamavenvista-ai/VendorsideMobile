import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  FileUp,
  Send,
  Truck,
  X,
} from 'lucide-react';
import {
  OtgCreateAsnInput,
  OtgPoInspectionDetail,
  OtgRaiseInspectionInput,
  OtgSendMessageInput,
} from '../../types/vendx';

interface CreateAsnSheetProps {
  initial: Partial<OtgCreateAsnInput> & { maxQty?: number };
  invoiceRegisterEnabled: boolean;
  onClose: () => void;
  onSubmit: (input: OtgCreateAsnInput) => Promise<void> | void;
}

export const CreateAsnSheet: React.FC<CreateAsnSheetProps> = ({
  initial,
  invoiceRegisterEnabled,
  onClose,
  onSubmit,
}) => {
  const [mode, setMode] = useState<'asn_only' | 'invoice_and_asn'>(
    invoiceRegisterEnabled ? 'invoice_and_asn' : 'asn_only'
  );
  const [poNumber, setPoNumber] = useState(initial.poNumber ?? 'PO-45009128');
  const [materialName, setMaterialName] = useState(
    initial.materialName ?? '200L HDPE Industrial Drum Blue'
  );
  const [dispatchQty, setDispatchQty] = useState(
    String(initial.dispatchQty ?? initial.maxQty ?? 100)
  );
  const [dispatchDate, setDispatchDate] = useState(initial.dispatchDate ?? '30/11/2026');
  const [transporter, setTransporter] = useState(initial.transporter ?? 'TCI Express Freight');
  const [vehicleNo, setVehicleNo] = useState(initial.vehicleNo ?? 'MH-04-JK-8821');
  const [invoiceNo, setInvoiceNo] = useState(initial.invoiceNo ?? 'INV/26-27/1148');
  const [invoiceDate, setInvoiceDate] = useState(initial.invoiceDate ?? '30/11/2026');
  const [pdfFileName, setPdfFileName] = useState<string>(
    initial.pdfFileName ?? 'Tax_Invoice_1148.pdf'
  );
  const [supportingFileName, setSupportingFileName] = useState<string>(
    initial.supportingFileName ?? 'Packing_List_1148.pdf'
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async () => {
    const qty = Number(dispatchQty);
    if (!poNumber.trim()) {
      setError('PO Number is required.');
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      setError('Dispatch quantity must be greater than zero.');
      return;
    }
    if (initial.maxQty && qty > initial.maxQty) {
      setError(`Dispatch qty (${qty}) exceeds pending qty (${initial.maxQty}).`);
      return;
    }
    if (!transporter.trim() || !vehicleNo.trim()) {
      setError('Transporter and vehicle number are required.');
      return;
    }
    if (mode === 'invoice_and_asn' && !invoiceNo.trim()) {
      setError('Invoice number is required for Invoice + ASN submission.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        mode,
        poId: initial.poId ?? 'po-custom',
        poNumber: poNumber.trim(),
        lineItemId: initial.lineItemId ?? 'li-10',
        materialCode: initial.materialCode ?? 'MAT-001',
        materialName: materialName.trim() || 'Dispatched Material',
        dispatchQty: qty,
        uom: initial.uom ?? 'NOS',
        dispatchDate: dispatchDate.trim() || '30/11/2026',
        transporter: transporter.trim(),
        vehicleNo: vehicleNo.trim().toUpperCase(),
        invoiceNo: mode === 'invoice_and_asn' ? invoiceNo.trim() : undefined,
        invoiceDate: mode === 'invoice_and_asn' ? invoiceDate.trim() : undefined,
        pdfFileName: mode === 'invoice_and_asn' ? pdfFileName : undefined,
        supportingFileName: mode === 'invoice_and_asn' ? supportingFileName : undefined,
        companyId: initial.companyId ?? '101',
        companyCode: initial.companyCode ?? 'GODREJ',
        purchaseOrgData: initial.purchaseOrgData ?? '1000',
        purchaseGroupData: initial.purchaseGroupData ?? 'P01',
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit ASN.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="absolute inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] flex items-end justify-center">
      <div className="w-full max-h-[88%] bg-white dark:bg-slate-900 rounded-t-[26px] border-t border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Truck className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">
                {invoiceRegisterEnabled ? 'Create ASN / Invoice' : 'Create ASN'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                {poNumber} · {materialName}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ASN sheet"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3 thin-scrollbar text-xs">
          {invoiceRegisterEnabled && (
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setMode('invoice_and_asn')}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'invoice_and_asn'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Invoice + ASN
              </button>
              <button
                type="button"
                onClick={() => setMode('asn_only')}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'asn_only'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                ASN Only
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                PO Number
              </span>
              <input
                type="text"
                value={poNumber}
                onChange={(e) => setPoNumber(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Dispatch Qty ({initial.uom ?? 'NOS'})
              </span>
              <input
                type="number"
                min={1}
                value={dispatchQty}
                onChange={(e) => setDispatchQty(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold tabular-nums"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Material Description
            </span>
            <input
              type="text"
              value={materialName}
              onChange={(e) => setMaterialName(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Transporter
              </span>
              <input
                type="text"
                value={transporter}
                onChange={(e) => setTransporter(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Vehicle No
              </span>
              <input
                type="text"
                value={vehicleNo}
                onChange={(e) => setVehicleNo(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs uppercase tabular-nums"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Dispatch Date
            </span>
            <input
              type="text"
              value={dispatchDate}
              onChange={(e) => setDispatchDate(e.target.value)}
              placeholder="DD/MM/YYYY"
              className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
            />
          </label>

          {mode === 'invoice_and_asn' && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="text-[11px] font-bold text-blue-700 dark:text-blue-400">
                Invoice Details
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Invoice No *
                  </span>
                  <input
                    type="text"
                    value={invoiceNo}
                    onChange={(e) => setInvoiceNo(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Invoice Date
                  </span>
                  <input
                    type="text"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPdfFileName(`Tax_Invoice_${Math.floor(1000 + Math.random() * 9000)}.pdf`)
                  }
                  className="min-h-[44px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 text-[11px] font-medium truncate"
                >
                  <FileUp className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
                  <span className="truncate">{pdfFileName}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSupportingFileName(`EWay_Bill_${Math.floor(1000 + Math.random() * 9000)}.pdf`)
                  }
                  className="min-h-[44px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 text-[11px] font-medium truncate"
                >
                  <Camera className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
                  <span className="truncate">{supportingFileName}</span>
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-medium">
              {error}
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirm}
            className="min-h-[46px] rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting
              ? 'Submitting...'
              : mode === 'invoice_and_asn'
              ? 'Submit Invoice + ASN'
              : 'Submit ASN'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface RaiseInspectionSheetProps {
  defaultType: 'External' | 'Pending Internal' | 'Internal & Joint';
  onClose: () => void;
  onSubmit: (input: OtgRaiseInspectionInput) => Promise<void> | void;
}

export const RaiseInspectionSheet: React.FC<RaiseInspectionSheetProps> = ({
  defaultType,
  onClose,
  onSubmit,
}) => {
  const [mode, setMode] = useState<'raise_inspection' | 'ready_lot'>('raise_inspection');
  const [poNumber, setPoNumber] = useState('PO-45009128');
  const [asnNumber, setAsnNumber] = useState('ASN-2026-5501');
  const [scheduledDate, setScheduledDate] = useState('02/12/2026');
  const [lotQty, setLotQty] = useState('180');
  const [plant, setPlant] = useState('Godrej Dahej Chemical Hub');
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    const qty = Number(lotQty);
    if (!poNumber.trim() || !Number.isFinite(qty) || qty <= 0) {
      setError('PO Number and valid lot quantity are required.');
      return;
    }
    setError(null);
    await onSubmit({
      mode,
      poNumber: poNumber.trim(),
      asnNumber: asnNumber.trim() || '-',
      inspectionType: defaultType,
      scheduledDate: scheduledDate.trim() || '02/12/2026',
      lotQty: qty,
      uom: 'NOS',
      plant: plant.trim() || 'Godrej Plant',
      remarks: remarks.trim() || 'Lot ready for QA clearance',
    });
    onClose();
  };

  return (
    <div className="absolute inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] flex items-end justify-center">
      <div className="w-full max-h-[84%] bg-white dark:bg-slate-900 rounded-t-[26px] border-t border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span className="text-sm font-bold">{defaultType} Request</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspection sheet"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3 text-xs">
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setMode('raise_inspection')}
              className={`min-h-[38px] rounded-lg text-xs font-semibold ${
                mode === 'raise_inspection'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              Raise Inspection
            </button>
            <button
              type="button"
              onClick={() => setMode('ready_lot')}
              className={`min-h-[38px] rounded-lg text-xs font-semibold ${
                mode === 'ready_lot'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              Ready Lot Submit
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                PO Number *
              </span>
              <input
                type="text"
                value={poNumber}
                onChange={(e) => setPoNumber(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                ASN Reference
              </span>
              <input
                type="text"
                value={asnNumber}
                onChange={(e) => setAsnNumber(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Inspection Date
              </span>
              <input
                type="text"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Lot Qty *
              </span>
              <input
                type="number"
                min={1}
                value={lotQty}
                onChange={(e) => setLotQty(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Plant Location
            </span>
            <input
              type="text"
              value={plant}
              onChange={(e) => setPlant(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              QA Remarks
            </span>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Batch readiness, test cert details..."
              className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </label>

          {error && (
            <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs">
              {error}
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="min-h-[46px] rounded-xl bg-blue-700 text-white text-xs font-semibold"
          >
            {mode === 'ready_lot' ? 'Submit Ready Lot' : 'Raise Inspection'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface SendMessageSheetProps {
  initialPoNumber?: string;
  initialSubject?: string;
  onClose: () => void;
  onSend: (input: OtgSendMessageInput) => Promise<void> | void;
}

export const SendMessageSheet: React.FC<SendMessageSheetProps> = ({
  initialPoNumber,
  initialSubject,
  onClose,
  onSend,
}) => {
  const [poNumber, setPoNumber] = useState(initialPoNumber ?? 'PO-45009084');
  const [subject, setSubject] = useState(initialSubject ?? '');
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSend = async () => {
    if (!body.trim()) {
      setError('Message body is required.');
      return;
    }
    setError(null);
    await onSend({
      poNumber: poNumber.trim() || 'PO-45009084',
      subject: subject.trim() || `Update on ${poNumber.trim() || 'PO'}`,
      body: body.trim(),
    });
    onClose();
  };

  return (
    <div className="absolute inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] flex items-end justify-center">
      <div className="w-full max-h-[82%] bg-white dark:bg-slate-900 rounded-t-[26px] border-t border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <span className="text-sm font-bold">Send PO Message</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close compose message"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3 text-xs">
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              PO Reference
            </span>
            <input
              type="text"
              value={poNumber}
              onChange={(e) => setPoNumber(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Subject
            </span>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={`Dispatch / Schedule update for ${poNumber}`}
              className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Message Body *
            </span>
            <textarea
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write message to Godrej procurement team..."
              className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </label>

          {error && (
            <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs">
              {error}
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSend}
            className="min-h-[46px] rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            Send Message
          </button>
        </div>
      </div>
    </div>
  );
};

interface PoInspectionModalProps {
  poNumber: string;
  details: OtgPoInspectionDetail[];
  onClose: () => void;
}

export const PoInspectionModal: React.FC<PoInspectionModalProps> = ({
  poNumber,
  details,
  onClose,
}) => (
  <div className="absolute inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] flex items-end justify-center">
    <div className="w-full max-h-[75%] bg-white dark:bg-slate-900 rounded-t-[26px] border-t border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
      <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div>
          <div className="text-sm font-bold">Line-Item Inspection Details</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {poNumber}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close inspection details"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-2.5 text-xs thin-scrollbar">
        {details.length === 0 ? (
          <div className="p-4 text-center text-slate-500 dark:text-slate-400">
            No inspection line items configured for this PO.
          </div>
        ) : (
          details.map((item) => (
            <div
              key={item.lineItemId}
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                  {item.materialName}
                </span>
                <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 shrink-0">
                  {item.status}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {item.inspectionType} · {item.agency} · {item.scheduledDate}
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300">{item.remarks}</div>
            </div>
          ))
        )}
      </div>
    </div>
  </div>
);
