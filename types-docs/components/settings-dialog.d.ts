import { FC } from 'react';
interface SettingsDialogProps {
    isOpen: boolean;
    onClose: () => void;
}
declare const SettingsDialog: FC<SettingsDialogProps>;
export default SettingsDialog;
