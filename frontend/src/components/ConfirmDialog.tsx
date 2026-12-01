import { AlertTriangle } from "lucide-react";
import { useI18n } from "../i18n";
import { Button } from "./Button";
import { Modal } from "./Modal";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  danger = false,
  loading = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const { t } = useI18n();
  const confirm = confirmLabel ?? t("common.confirm");
  const cancel = cancelLabel ?? t("common.cancel");
  return (
    <Modal
      open={open}
      onClose={loading ? () => undefined : onClose}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            {cancel}
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            onClick={() => void onConfirm()}
            loading={loading}
          >
            {confirm}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3 rounded-xl border border-line bg-surface/70 p-4 text-sm text-muted">
        <span
          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            danger ? "bg-red-500/10 text-red-500" : "bg-accent/10 text-accent"
          }`}
        >
          <AlertTriangle className="h-4 w-4" />
        </span>
        <p className="leading-relaxed">
          {danger ? t("confirm.dangerDescription") : t("confirm.defaultDescription")}
        </p>
      </div>
    </Modal>
  );
}
