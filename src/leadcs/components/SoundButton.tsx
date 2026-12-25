import { Volume2, VolumeX } from 'lucide-react';
import { toggleMusic } from '../lib/audio';

/** The sound of the whole site, on or off: always in the bottom right corner. It steps up when the foot of the page comes in (see Contact). */
export default function SoundButton({ on }: { on: boolean }) {
  const Icon = on ? Volume2 : VolumeX;
  return (
    <button type="button" onClick={toggleMusic} aria-pressed={on} aria-label="Sound" data-sound="" data-site-nav className="sound">
      <Icon size={24} strokeWidth={2.1} aria-hidden="true" />
      <span aria-hidden="true" className="sound__word">
        Sound {on ? 'on' : 'off'}
      </span>
    </button>
  );
}
