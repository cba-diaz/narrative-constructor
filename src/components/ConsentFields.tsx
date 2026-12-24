import { Link } from 'react-router-dom';
import { Checkbox } from '@/components/ui/checkbox';
import { CONSENT_CONTACT_TEXT } from '@/lib/consent';

interface ConsentFieldsProps {
  accepted: boolean;
  contact: boolean;
  onAcceptedChange: (value: boolean) => void;
  onContactChange: (value: boolean) => void;
  error?: string;
  disabled?: boolean;
}

export function ConsentFields({
  accepted,
  contact,
  onAcceptedChange,
  onContactChange,
  error,
  disabled,
}: ConsentFieldsProps) {
  return (
    <div className="permisos">
      <div className="permiso">
        <Checkbox
          id="consent-required"
          checked={accepted}
          onCheckedChange={(v) => onAcceptedChange(v === true)}
          disabled={disabled}
          aria-invalid={!!error && !accepted}
          className="mt-0.5"
        />
        <label htmlFor="consent-required" className="permiso-txt">
          Leí la{' '}
          <Link to="/privacidad" target="_blank" className="text-primary underline underline-offset-2">
            Política de Privacidad
          </Link>{' '}
          y autorizo que mi nombre, mi correo, el nombre de mi startup y todo lo que escriba en el
          constructor se usen para crear mi pitch y se guarden también en la plataforma de Pitch de
          Película (pitchdepelicula.com).
        </label>
      </div>
      <div className="permiso">
        <Checkbox
          id="consent-contact"
          checked={contact}
          onCheckedChange={(v) => onContactChange(v === true)}
          disabled={disabled}
          aria-invalid={!!error && !contact}
          className="mt-0.5"
        />
        <label htmlFor="consent-contact" className="permiso-txt">
          {CONSENT_CONTACT_TEXT}
        </label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}

export const CONSENT_REQUIRED_ERROR =
  'Para entrar al constructor necesitas aceptar las dos autorizaciones.';

/** La primera casilla que falta marcar, para llevar el foco ahí */
export const casillaPendiente = (accepted: boolean, contact: boolean) =>
  !accepted ? 'consent-required' : !contact ? 'consent-contact' : null;
