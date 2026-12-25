import { CARD_H, CARD_W, drawDelegateCard } from '../components/journey/cardArt';
import Picture from './Picture';

export default function DelegateCard({ name, number }: { name: string; number: string }) {
  return (
    <Picture
      draw={(canvas, isCurrent) => drawDelegateCard(canvas, { name, number }, isCurrent)}
      subject={name + number}
      label={`Stone delegate card: ${name}, ${number}, registered delegate, LEAD CS 13.0`}
      file="lead-cs-13-delegate-card.png"
      size={[CARD_W, CARD_H]}
      noun="card"
    />
  );
}
