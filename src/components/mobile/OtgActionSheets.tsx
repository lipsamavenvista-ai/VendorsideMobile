import React, { useState } from 'react';
import {
  Box,
  Button,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { MOBILE_BORDER, mobileCancelBtnSx, mobilePrimaryBtnSx } from './mobileChromeSx';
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

const iconSm = { width: 16, height: 16 } as const;
const iconXs = { width: 14, height: 14 } as const;

const overlaySx = {
  position: 'absolute',
  inset: 0,
  zIndex: 40,
  bgcolor: 'rgba(2, 6, 23, 0.5)',
  backdropFilter: 'blur(2px)',
  display: 'flex',
  alignItems: 'flex-end',
  justifyContent: 'center',
} as const;

const sheetSx = {
  width: '100%',
  bgcolor: 'background.paper',
  borderTopLeftRadius: '26px',
  borderTopRightRadius: '26px',
  borderTop: 1,
  borderColor: MOBILE_BORDER,
  boxShadow: 7,
  display: 'flex',
  flexDirection: 'column',
} as const;

const headerSx = {
  px: 2,
  py: 1.75,
  borderBottom: 1,
  borderColor: MOBILE_BORDER,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 1,
} as const;

const bodySx = {
  flex: 1,
  overflowY: 'auto',
  px: 2,
  py: 1.75,
  display: 'flex',
  flexDirection: 'column',
  gap: 1.5,
  fontSize: 12,
} as const;

const footerSx = {
  px: 2,
  py: 1.5,
  borderTop: 1,
  borderColor: MOBILE_BORDER,
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: 1.25,
} as const;

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    height: 44,
    borderRadius: '12px',
    bgcolor: (theme: { palette: { mode: string } }) =>
      theme.palette.mode === 'dark' ? '#1e293b' : '#f8fafc',
    fontSize: 12,
  },
  '& .MuiOutlinedInput-input': {
    py: 0,
    px: 1.5,
  },
} as const;

const labelSx = {
  fontSize: 11,
  fontWeight: 600,
  color: 'text.secondary',
} as const;

const segmentTrackSx = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  p: 0.5,
  borderRadius: '12px',
  bgcolor: (theme: { palette: { mode: string } }) =>
    theme.palette.mode === 'dark' ? '#1e293b' : '#f1f5f9',
} as const;

const segmentBtnSx = (active: boolean) => ({
  minHeight: 38,
  borderRadius: '8px',
  fontSize: 12,
  fontWeight: 600,
  textTransform: 'none' as const,
  transition: 'all 180ms cubic-bezier(0.22, 1, 0.36, 1)',
  boxShadow: active ? 1 : 'none',
  bgcolor: active ? 'background.paper' : 'transparent',
  color: active ? 'text.primary' : 'text.secondary',
  '&:hover': {
    bgcolor: active ? 'background.paper' : 'action.hover',
  },
});

const errorBoxSx = {
  p: 1.25,
  borderRadius: '12px',
  bgcolor: (theme: { palette: { mode: string } }) =>
    theme.palette.mode === 'dark' ? 'rgba(69, 10, 10, 0.4)' : '#fef2f2',
  border: 1,
  borderColor: (theme: { palette: { mode: string } }) =>
    theme.palette.mode === 'dark' ? '#7f1d1d' : '#fecaca',
  color: (theme: { palette: { mode: string } }) =>
    theme.palette.mode === 'dark' ? '#fca5a5' : '#b91c1c',
  fontSize: 12,
  fontWeight: 500,
} as const;

const cancelBtnSx = { ...mobileCancelBtnSx, minHeight: 46, borderRadius: '12px' } as const;
const primaryBtnSx = { ...mobilePrimaryBtnSx, minHeight: 46, borderRadius: '12px' } as const;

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
    <Box className="vendx-backdrop-in" sx={overlaySx}>
      <Paper className="vendx-sheet-up" elevation={0} sx={{ ...sheetSx, maxHeight: '88%' }}>
        <Box sx={headerSx}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
            <Box sx={{ color: 'primary.main', display: 'inline-flex', flexShrink: 0 }}>
              <Truck style={iconSm} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                {invoiceRegisterEnabled ? 'Create ASN / Invoice' : 'Create ASN'}
              </Typography>
              <Typography
                className="tabular-nums"
                sx={{ fontSize: 11, color: 'text.secondary' }}
                noWrap
              >
                {poNumber} · {materialName}
              </Typography>
            </Box>
          </Box>
          <IconButton
            aria-label="Close ASN sheet"
            onClick={onClose}
            sx={{ width: 44, height: 44, color: 'text.secondary' }}
          >
            <X style={iconSm} />
          </IconButton>
        </Box>

        <Box className="thin-scrollbar" sx={bodySx}>
          {invoiceRegisterEnabled && (
            <Box sx={segmentTrackSx}>
              <Button
                type="button"
                onClick={() => setMode('invoice_and_asn')}
                sx={segmentBtnSx(mode === 'invoice_and_asn')}
              >
                Invoice + ASN
              </Button>
              <Button
                type="button"
                onClick={() => setMode('asn_only')}
                sx={segmentBtnSx(mode === 'asn_only')}
              >
                ASN Only
              </Button>
            </Box>
          )}

          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
            <Stack spacing={0.5} component="label">
              <Typography sx={labelSx}>PO Number</Typography>
              <TextField
                fullWidth
                value={poNumber}
                onChange={(e) => setPoNumber(e.target.value)}
                className="tabular-nums"
                sx={fieldSx}
              />
            </Stack>
            <Stack spacing={0.5} component="label">
              <Typography sx={labelSx}>Dispatch Qty ({initial.uom ?? 'NOS'})</Typography>
              <TextField
                fullWidth
                type="number"
                inputProps={{ min: 1 }}
                value={dispatchQty}
                onChange={(e) => setDispatchQty(e.target.value)}
                className="tabular-nums"
                sx={{
                  ...fieldSx,
                  '& .MuiOutlinedInput-root': {
                    ...fieldSx['& .MuiOutlinedInput-root'],
                    fontWeight: 600,
                  },
                }}
              />
            </Stack>
          </Box>

          <Stack spacing={0.5} component="label">
            <Typography sx={labelSx}>Material Description</Typography>
            <TextField
              fullWidth
              value={materialName}
              onChange={(e) => setMaterialName(e.target.value)}
              sx={fieldSx}
            />
          </Stack>

          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
            <Stack spacing={0.5} component="label">
              <Typography sx={labelSx}>Transporter</Typography>
              <TextField
                fullWidth
                value={transporter}
                onChange={(e) => setTransporter(e.target.value)}
                sx={fieldSx}
              />
            </Stack>
            <Stack spacing={0.5} component="label">
              <Typography sx={labelSx}>Vehicle No</Typography>
              <TextField
                fullWidth
                value={vehicleNo}
                onChange={(e) => setVehicleNo(e.target.value)}
                className="tabular-nums"
                sx={{
                  ...fieldSx,
                  '& .MuiOutlinedInput-input': {
                    ...fieldSx['& .MuiOutlinedInput-input'],
                    textTransform: 'uppercase',
                  },
                }}
              />
            </Stack>
          </Box>

          <Stack spacing={0.5} component="label">
            <Typography sx={labelSx}>Dispatch Date</Typography>
            <TextField
              fullWidth
              value={dispatchDate}
              onChange={(e) => setDispatchDate(e.target.value)}
              placeholder="DD/MM/YYYY"
              className="tabular-nums"
              sx={fieldSx}
            />
          </Stack>

          {mode === 'invoice_and_asn' && (
            <Stack
              spacing={1.25}
              sx={{ pt: 1, borderTop: 1, borderColor: MOBILE_BORDER }}
            >
              <Typography sx={{ fontSize: 11, fontWeight: 700, color: 'primary.main' }}>
                Invoice Details
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
                <Stack spacing={0.5} component="label">
                  <Typography sx={labelSx}>Invoice No *</Typography>
                  <TextField
                    fullWidth
                    value={invoiceNo}
                    onChange={(e) => setInvoiceNo(e.target.value)}
                    className="tabular-nums"
                    sx={fieldSx}
                  />
                </Stack>
                <Stack spacing={0.5} component="label">
                  <Typography sx={labelSx}>Invoice Date</Typography>
                  <TextField
                    fullWidth
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    className="tabular-nums"
                    sx={fieldSx}
                  />
                </Stack>
              </Box>

              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                <Button
                  type="button"
                  onClick={() =>
                    setPdfFileName(`Tax_Invoice_${Math.floor(1000 + Math.random() * 9000)}.pdf`)
                  }
                  sx={{
                    minHeight: 44,
                    px: 1.25,
                    borderRadius: '12px',
                    border: 1,
                    borderColor: MOBILE_BORDER,
                    justifyContent: 'flex-start',
                    gap: 0.75,
                    fontSize: 11,
                    fontWeight: 500,
                    color: 'text.primary',
                    overflow: 'hidden',
                  }}
                >
                  <Box component="span" sx={{ color: 'primary.main', display: 'inline-flex', flexShrink: 0 }}>
                    <FileUp style={iconXs} />
                  </Box>
                  <Typography component="span" noWrap sx={{ fontSize: 11, fontWeight: 500 }}>
                    {pdfFileName}
                  </Typography>
                </Button>
                <Button
                  type="button"
                  onClick={() =>
                    setSupportingFileName(
                      `EWay_Bill_${Math.floor(1000 + Math.random() * 9000)}.pdf`
                    )
                  }
                  sx={{
                    minHeight: 44,
                    px: 1.25,
                    borderRadius: '12px',
                    border: 1,
                    borderColor: MOBILE_BORDER,
                    justifyContent: 'flex-start',
                    gap: 0.75,
                    fontSize: 11,
                    fontWeight: 500,
                    color: 'text.primary',
                    overflow: 'hidden',
                  }}
                >
                  <Box component="span" sx={{ color: 'primary.main', display: 'inline-flex', flexShrink: 0 }}>
                    <Camera style={iconXs} />
                  </Box>
                  <Typography component="span" noWrap sx={{ fontSize: 11, fontWeight: 500 }}>
                    {supportingFileName}
                  </Typography>
                </Button>
              </Box>
            </Stack>
          )}

          {error && <Box sx={errorBoxSx}>{error}</Box>}
        </Box>

        <Box sx={footerSx}>
          <Button type="button" onClick={onClose} sx={cancelBtnSx}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={submitting}
            onClick={handleConfirm}
            sx={primaryBtnSx}
          >
            <CheckCircle2 style={iconSm} />
            {submitting
              ? 'Submitting...'
              : mode === 'invoice_and_asn'
                ? 'Submit Invoice + ASN'
                : 'Submit ASN'}
          </Button>
        </Box>
      </Paper>
    </Box>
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
    <Box className="vendx-backdrop-in" sx={overlaySx}>
      <Paper className="vendx-sheet-up" elevation={0} sx={{ ...sheetSx, maxHeight: '84%' }}>
        <Box sx={headerSx}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ color: 'primary.main', display: 'inline-flex', flexShrink: 0 }}>
              <ClipboardCheck style={iconSm} />
            </Box>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {defaultType} Request
            </Typography>
          </Box>
          <IconButton
            aria-label="Close inspection sheet"
            onClick={onClose}
            sx={{ width: 44, height: 44, color: 'text.secondary' }}
          >
            <X style={iconSm} />
          </IconButton>
        </Box>

        <Box sx={bodySx}>
          <Box sx={segmentTrackSx}>
            <Button
              type="button"
              onClick={() => setMode('raise_inspection')}
              sx={segmentBtnSx(mode === 'raise_inspection')}
            >
              Raise Inspection
            </Button>
            <Button
              type="button"
              onClick={() => setMode('ready_lot')}
              sx={segmentBtnSx(mode === 'ready_lot')}
            >
              Ready Lot Submit
            </Button>
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
            <Stack spacing={0.5} component="label">
              <Typography sx={labelSx}>PO Number *</Typography>
              <TextField
                fullWidth
                value={poNumber}
                onChange={(e) => setPoNumber(e.target.value)}
                className="tabular-nums"
                sx={fieldSx}
              />
            </Stack>
            <Stack spacing={0.5} component="label">
              <Typography sx={labelSx}>ASN Reference</Typography>
              <TextField
                fullWidth
                value={asnNumber}
                onChange={(e) => setAsnNumber(e.target.value)}
                className="tabular-nums"
                sx={fieldSx}
              />
            </Stack>
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
            <Stack spacing={0.5} component="label">
              <Typography sx={labelSx}>Inspection Date</Typography>
              <TextField
                fullWidth
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="tabular-nums"
                sx={fieldSx}
              />
            </Stack>
            <Stack spacing={0.5} component="label">
              <Typography sx={labelSx}>Lot Qty *</Typography>
              <TextField
                fullWidth
                type="number"
                inputProps={{ min: 1 }}
                value={lotQty}
                onChange={(e) => setLotQty(e.target.value)}
                className="tabular-nums"
                sx={fieldSx}
              />
            </Stack>
          </Box>

          <Stack spacing={0.5} component="label">
            <Typography sx={labelSx}>Plant Location</Typography>
            <TextField
              fullWidth
              value={plant}
              onChange={(e) => setPlant(e.target.value)}
              sx={fieldSx}
            />
          </Stack>

          <Stack spacing={0.5} component="label">
            <Typography sx={labelSx}>QA Remarks</Typography>
            <TextField
              fullWidth
              multiline
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Batch readiness, test cert details..."
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: (theme) =>
                    theme.palette.mode === 'dark' ? '#1e293b' : '#f8fafc',
                  fontSize: 12,
                },
              }}
            />
          </Stack>

          {error && (
            <Box
              sx={{
                p: 1.25,
                borderRadius: '12px',
                bgcolor: (theme) =>
                  theme.palette.mode === 'dark' ? 'rgba(69, 10, 10, 0.4)' : '#fef2f2',
                color: (theme) => (theme.palette.mode === 'dark' ? '#fca5a5' : '#b91c1c'),
                fontSize: 12,
              }}
            >
              {error}
            </Box>
          )}
        </Box>

        <Box sx={footerSx}>
          <Button type="button" onClick={onClose} sx={cancelBtnSx}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit} sx={primaryBtnSx}>
            {mode === 'ready_lot' ? 'Submit Ready Lot' : 'Raise Inspection'}
          </Button>
        </Box>
      </Paper>
    </Box>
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
    <Box className="vendx-backdrop-in" sx={overlaySx}>
      <Paper className="vendx-sheet-up" elevation={0} sx={{ ...sheetSx, maxHeight: '82%' }}>
        <Box sx={headerSx}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            Send PO Message
          </Typography>
          <IconButton
            aria-label="Close compose message"
            onClick={onClose}
            sx={{ width: 44, height: 44, color: 'text.secondary' }}
          >
            <X style={iconSm} />
          </IconButton>
        </Box>

        <Box sx={bodySx}>
          <Stack spacing={0.5} component="label">
            <Typography sx={labelSx}>PO Reference</Typography>
            <TextField
              fullWidth
              value={poNumber}
              onChange={(e) => setPoNumber(e.target.value)}
              className="tabular-nums"
              sx={fieldSx}
            />
          </Stack>
          <Stack spacing={0.5} component="label">
            <Typography sx={labelSx}>Subject</Typography>
            <TextField
              fullWidth
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={`Dispatch / Schedule update for ${poNumber}`}
              sx={fieldSx}
            />
          </Stack>
          <Stack spacing={0.5} component="label">
            <Typography sx={labelSx}>Message Body *</Typography>
            <TextField
              fullWidth
              multiline
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write message to Godrej procurement team..."
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  bgcolor: (theme) =>
                    theme.palette.mode === 'dark' ? '#1e293b' : '#f8fafc',
                  fontSize: 12,
                },
              }}
            />
          </Stack>

          {error && (
            <Box
              sx={{
                p: 1.25,
                borderRadius: '12px',
                bgcolor: (theme) =>
                  theme.palette.mode === 'dark' ? 'rgba(69, 10, 10, 0.4)' : '#fef2f2',
                color: (theme) => (theme.palette.mode === 'dark' ? '#fca5a5' : '#b91c1c'),
                fontSize: 12,
              }}
            >
              {error}
            </Box>
          )}
        </Box>

        <Box sx={footerSx}>
          <Button type="button" onClick={onClose} sx={cancelBtnSx}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSend} sx={primaryBtnSx}>
            <Send style={iconXs} />
            Send Message
          </Button>
        </Box>
      </Paper>
    </Box>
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
  <Box className="vendx-backdrop-in" sx={overlaySx}>
    <Paper className="vendx-sheet-up" elevation={0} sx={{ ...sheetSx, maxHeight: '75%' }}>
      <Box sx={headerSx}>
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            Line-Item Inspection Details
          </Typography>
          <Typography className="tabular-nums" sx={{ fontSize: 11, color: 'text.secondary' }}>
            {poNumber}
          </Typography>
        </Box>
        <IconButton
          aria-label="Close inspection details"
          onClick={onClose}
          sx={{ width: 44, height: 44, color: 'text.secondary' }}
        >
          <X style={iconSm} />
        </IconButton>
      </Box>
      <Box className="thin-scrollbar" sx={{ ...bodySx, gap: 1.25 }}>
        {details.length === 0 ? (
          <Box sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>
            No inspection line items configured for this PO.
          </Box>
        ) : (
          details.map((item) => (
            <Box
              key={item.lineItemId}
              sx={{
                p: 1.5,
                borderRadius: '12px',
                bgcolor: (theme) =>
                  theme.palette.mode === 'dark' ? 'rgba(30, 41, 59, 0.7)' : '#f8fafc',
                border: 1,
                borderColor: MOBILE_BORDER,
                display: 'flex',
                flexDirection: 'column',
                gap: 0.5,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                <Typography noWrap sx={{ fontWeight: 700 }}>
                  {item.materialName}
                </Typography>
                <Typography
                  sx={{ fontSize: 11, fontWeight: 600, color: 'primary.main', flexShrink: 0 }}
                >
                  {item.status}
                </Typography>
              </Box>
              <Typography className="tabular-nums" sx={{ fontSize: 11, color: 'text.secondary' }}>
                {item.inspectionType} · {item.agency} · {item.scheduledDate}
              </Typography>
              <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>{item.remarks}</Typography>
            </Box>
          ))
        )}
      </Box>
    </Paper>
  </Box>
);
