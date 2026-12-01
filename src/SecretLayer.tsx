import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';

type EventId = 'wolf' | 'bull' | 'coin' | 'terminal' | 'telephone' | 'wolfmode' | 'yacht';
type SecretStore = { discovered: EventId[]; sound: boolean };
const secretKey = 'hubris-secret-events';
const readStore = (): SecretStore => { try { return JSON.parse(localStorage.getItem(secretKey) || 'null') ?? { discovered: [], sound: true }; } catch { return { discovered: [], sound: true }; } };

function Coins({ active }: { active: boolean }) {
  const group = useRef<THREE.Group>(null);
  useFrame((state, delta) => { if (group.current) { group.current.rotation.y += delta * (active ? 0.8 : 0.16); group.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.25) * 0.12; } });
  return <group ref={group}>{Array.from({ length: active ? 7 : 3 }).map((_, index) => <mesh key={index} position={[(index - 3) * 0.38, Math.sin(index * 1.7) * 0.24, Math.cos(index) * 0.16]} rotation={[Math.PI / 2, index * 0.35, 0]}><cylinderGeometry args={[0.22, 0.22, 0.055, 32]} /><meshStandardMaterial color="#C9A84C" metalness={0.92} roughness={0.18} emissive="#2A2108" emissiveIntensity={0.25} /></mesh>)}</group>;
}

function Bull({ visible }: { visible: boolean }) {
  const group = useRef<THREE.Group>(null);
  useFrame((state) => { if (group.current) group.current.position.y = Math.sin(state.clock.elapsedTime * 1.2) * 0.025; });
  if (!visible) return null;
  return <group ref={group} position={[0, -0.12, 0]}><mesh scale={[0.9, 0.55, 0.55]}><sphereGeometry args={[0.62, 24, 16]} /><meshStandardMaterial color="#C9A84C" metalness={0.9} roughness={0.2} /></mesh><mesh position={[0.58, 0.18, 0]} scale={[0.58, 0.48, 0.48]}><sphereGeometry args={[0.48, 20, 12]} /><meshStandardMaterial color="#D9B85F" metalness={0.88} roughness={0.21} /></mesh><mesh position={[0.92, 0.5, 0.22]} rotation={[0, 0, -0.65]}><coneGeometry args={[0.11, 0.48, 12]} /><meshStandardMaterial color="#E2C46D" metalness={0.9} roughness={0.18} /></mesh><mesh position={[0.92, 0.5, -0.22]} rotation={[0, 0, -0.65]}><coneGeometry args={[0.11, 0.48, 12]} /><meshStandardMaterial color="#E2C46D" metalness={0.9} roughness={0.18} /></mesh>{[-0.34, 0.34].map((x) => <mesh key={x} position={[x, -0.58, 0]}><cylinderGeometry args={[0.09, 0.09, 0.75, 12]} /><meshStandardMaterial color="#B9933E" metalness={0.9} roughness={0.22} /></mesh>)}</group>;
}

function SecretScene({ bull }: { bull: boolean }) {
  return <><ambientLight intensity={0.28} /><directionalLight position={[3, 4, 5]} intensity={2.2} color="#FFE6A3" /><pointLight position={[-3, -1, 2]} intensity={1.2} color="#C9A84C" /><Bull visible={bull} />{!bull && <Coins active={false} />}</>;
}

function SecretCanvas({ bull }: { bull: boolean }) {
  return <Canvas dpr={[1, 1.5]} gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }} camera={{ position: [0, 0, 3.2], fov: 36 }}><Suspense fallback={null}><SecretScene bull={bull} /></Suspense></Canvas>;
}
const LazyCanvas = lazy(async () => ({ default: SecretCanvas }));

export default function SecretLayer({ equity }: { equity: number }) {
  const [store, setStore] = useState<SecretStore>(readStore);
  const [bullVisible, setBullVisible] = useState(false);
  const [coinVisible, setCoinVisible] = useState(false);
  const [wolfVisible, setWolfVisible] = useState(false);
  const [telephoneVisible, setTelephoneVisible] = useState(false);
  const [terminalVisible, setTerminalVisible] = useState(false);
  const [wolfMode, setWolfMode] = useState(false);
  const [terminalText, setTerminalText] = useState('');
  const [eventName, setEventName] = useState('');
  const [eventText, setEventText] = useState('');
  const [rareEventVisible, setRareEventVisible] = useState(false);
  const typed = useRef('');
  const clicks = useRef(0);
  const clickTimer = useRef<number | undefined>(undefined);

  const discover = (id: EventId, name: string, text: string) => {
    setStore(previous => {
      if (previous.discovered.includes(id)) return previous;
      const next = { ...previous, discovered: [...previous.discovered, id] };
      localStorage.setItem(secretKey, JSON.stringify(next));
      setEventName(name); setEventText(text); setRareEventVisible(true);
      window.setTimeout(() => setRareEventVisible(false), 5200);
      return next;
    });
  };

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) return;
    const timer = window.setInterval(() => {
      if (document.hidden || document.querySelector('.intro-overlay')) return;
      if (Math.random() > 0.78) { setCoinVisible(true); discover('coin', 'THE DOLLAR', 'Uma moeda dourada atravessou o mercado por alguns segundos.'); window.setTimeout(() => setCoinVisible(false), 4800); }
    }, 35000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => { if (equity >= 50000) discover('bull', 'THE BULL', 'O capital alcançou uma marca rara em Wall Street.'); }, [equity]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      typed.current = (typed.current + event.key.toUpperCase()).slice(-10);
      if (typed.current.endsWith('HUBRIS')) { setTerminalVisible(true); discover('terminal', 'SECRET TERMINAL', 'Uma combinação correta abriu o terminal oculto.'); }
      if (terminalVisible && event.key === 'Enter') {
        if (terminalText.trim().toLowerCase() === 'wolf') { setWolfMode(true); discover('wolfmode', 'WOLF MODE', 'O terminal respondeu à ambição.'); window.setTimeout(() => setWolfMode(false), 9000); }
        if (terminalText.trim().toLowerCase() === 'yacht') discover('yacht', 'THE YACHT', 'Uma silhueta de luxo apareceu além da linha do horizonte.');
      }
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [terminalVisible, terminalText]);

  useEffect(() => {
    const onPointerDown = () => { clicks.current += 1; window.clearTimeout(clickTimer.current); clickTimer.current = window.setTimeout(() => { clicks.current = 0; }, 2200); if (clicks.current === 7) { setTelephoneVisible(true); discover('telephone', 'THE TELEPHONE', 'Uma linha privada começou a tocar.'); } };
    window.addEventListener('pointerdown', onPointerDown); return () => window.removeEventListener('pointerdown', onPointerDown);
  }, []);

  useEffect(() => { if (!wolfVisible) return; const timer = window.setTimeout(() => setWolfVisible(false), 3200); return () => window.clearTimeout(timer); }, [wolfVisible]);

  const toggleSound = () => { const next = { ...store, sound: !store.sound }; setStore(next); localStorage.setItem(secretKey, JSON.stringify(next)); };
  const openBull = () => { setBullVisible(true); discover('bull', 'THE BULL', 'O touro dourado foi encontrado no mercado.'); window.setTimeout(() => setBullVisible(false), 6500); };

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cards = Array.from(document.querySelectorAll<HTMLElement>('.panel, .stat, .hero'));
    const cleanups = cards.map((card) => {
      const move = (event: PointerEvent) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        gsap.to(card, { rotateY: x * 2.2, rotateX: y * -2.2, transformPerspective: 900, duration: 0.45, ease: 'power2.out', overwrite: true });
      };
      const leave = () => gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.55, ease: 'power3.out', overwrite: true });
      card.addEventListener('pointermove', move);
      card.addEventListener('pointerleave', leave);
      return () => { card.removeEventListener('pointermove', move); card.removeEventListener('pointerleave', leave); };
    });
    return () => cleanups.forEach(cleanup => cleanup());
  }, []);

  return <>
    {coinVisible && <button type="button" className="secret-golden-coin" aria-label="Descobrir moeda secreta" onClick={() => { openBull(); setCoinVisible(false); }}><Suspense fallback={<span className="secret-coin-fallback">$</span>}><LazyCanvas bull={false} /></Suspense></button>}
    {bullVisible && <div className="secret-bull-stage" aria-label="Touro dourado secreto"><Suspense fallback={null}><LazyCanvas bull /></Suspense></div>}
    {wolfVisible && <div className="secret-wolf-shadow" aria-hidden="true" />}
    {telephoneVisible && <button type="button" className="secret-telephone" onClick={() => { setTelephoneVisible(false); setWolfVisible(true); discover('wolf', 'THE WOLF', 'A sombra da mesa cruzou o escritório.'); }}><span>LINE 1990</span><b>Telefone privado</b><small>Interromper chamada</small></button>}
    {rareEventVisible && <aside className="secret-achievement" role="status"><small>SECRET ACHIEVEMENT</small><b>{eventName}</b><p>{eventText}</p><span>{store.discovered.length} / 7 descobertos</span></aside>}
    {terminalVisible && <div className="secret-terminal-overlay" role="dialog" aria-label="Terminal secreto"><div className="secret-terminal"><header><b>HUBRIS // PRIVATE TERMINAL</b><button type="button" onClick={() => setTerminalVisible(false)}>×</button></header><pre>HUBRIS SECURE DESK 1990
{store.discovered.map(id => `- ${id}`).join('\n')}{store.discovered.length === 0 ? '\n- nenhum registro' : ''}</pre><label>HUBRIS &gt;<input value={terminalText} onChange={event => setTerminalText(event.target.value)} autoFocus /></label></div></div>}
    <button type="button" className="secret-sound-control" onClick={toggleSound} aria-label={store.sound ? 'Desativar sons secretos' : 'Ativar sons secretos'}>{store.sound ? 'SOM // ON' : 'SOM // OFF'}</button>
    {wolfMode && <div className="wolf-mode-overlay" aria-hidden="true" />}
  </>;
}
