import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { fetchActiveEmergencyAlerts, resolveEmergencyAlert } from '../services/api';
import { toast } from 'sonner';
import { AlertCircle, MapPin, Navigation, X, BellOff, Phone, User as UserIcon } from 'lucide-react';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Badge } from './ui/badge';

interface SOSAlertsProps {
  region: string;
  currentUserId: string;
}

export default function SOSAlerts({ region, currentUserId }: SOSAlertsProps) {
  const [activeAlerts, setActiveAlerts] = useState<any[]>([]);
  const [showNotification, setShowNotification] = useState(false);
  const [latestAlert, setLatestAlert] = useState<any | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const isMutedRef = useRef(false);

  // Initialize Audio Context on first interaction/mount
  const initAudio = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
  }, []);

  // Global click listener to unlock audio (browsers require interaction)
  useEffect(() => {
    const handleGlobalClick = () => {
      initAudio();
      window.removeEventListener('click', handleGlobalClick);
      window.removeEventListener('touchstart', handleGlobalClick);
    };
    window.addEventListener('click', handleGlobalClick);
    window.addEventListener('touchstart', handleGlobalClick);
    return () => {
      window.removeEventListener('click', handleGlobalClick);
      window.removeEventListener('touchstart', handleGlobalClick);
    };
  }, [initAudio]);

  const playEmergencySound = () => {
    if (isMutedRef.current || !audioContextRef.current) return;
    
    try {
        if (audioContextRef.current.state === 'suspended') {
            audioContextRef.current.resume();
        }

        const osc = audioContextRef.current.createOscillator();
        const gain = audioContextRef.current.createGain();

        osc.type = 'sawtooth';
        // Piercing alternating siren frequencies
        const now = audioContextRef.current.currentTime;
        osc.frequency.setValueAtTime(900, now);
        osc.frequency.exponentialRampToValueAtTime(1500, now + 0.4);
        osc.frequency.exponentialRampToValueAtTime(900, now + 0.8);
        
        // Full volume (but with a small ramp to avoid clipping)
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(1.0, now + 0.1);
        gain.gain.linearRampToValueAtTime(1.0, now + 0.8);
        gain.gain.linearRampToValueAtTime(0, now + 1.0);

        osc.connect(gain);
        gain.connect(audioContextRef.current.destination);

        osc.start();
        osc.stop(now + 1.0);
    } catch (err) {
        console.error("Audio error:", err);
    }
  };

  useEffect(() => {
    if (!region) return;

    // 1. Initial Load
    const loadAlerts = async () => {
      const alerts = await fetchActiveEmergencyAlerts(region);
      setActiveAlerts(alerts);
    };
    loadAlerts();

    // 2. Real-time Subscription
    const channel = supabase
      .channel(`emergency_alerts_${region}`)
      .on('postgres_changes', {
        event: '*', 
        schema: 'public',
        table: 'app_emergency_alerts',
        filter: `region=eq.${region}`
      }, (payload) => {
        if (payload.eventType === 'INSERT') {
          const newAlert = payload.new as any;
          if (newAlert.user_id === currentUserId) return; // Skip own alerts
          
          setActiveAlerts(prev => [newAlert, ...prev]);
          setLatestAlert(newAlert);
          setShowNotification(true);
          initAudio();
          // Beep 3 times
          let count = 0;
          const interval = setInterval(() => {
            playEmergencySound();
            count++;
            if (count >= 5) clearInterval(interval);
          }, 1000);

          toast.error(`🚨 SOS ALERT: ${newAlert.user_name} needs help!`, {
            duration: 10000,
            description: "An emergency alert has been broadcasted in your region."
          });
        } else if (payload.eventType === 'UPDATE') {
          const updated = payload.new as any;
          if (updated.status === 'resolved') {
            setActiveAlerts(prev => prev.filter(a => a.id !== updated.id));
            if (latestAlert?.id === updated.id) {
                setShowNotification(false);
            }
          }
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [region, currentUserId]);

  const handleResolve = async (id: string) => {
    try {
      await resolveEmergencyAlert(id);
      setActiveAlerts(prev => prev.filter(a => a.id !== id));
      setShowNotification(false);
      toast.success("Emergency marked as resolved.");
    } catch (err) {
      toast.error("Failed to resolve alert.");
    }
  };

  if (!latestAlert || !showNotification) return null;

  return (
    <Dialog open={showNotification} onOpenChange={setShowNotification}>
        <DialogContent className="sm:max-w-md border-4 border-red-600 bg-red-50 animate-pulse-slow">
            <DialogHeader>
                <DialogTitle className="text-3xl font-black text-red-700 flex items-center gap-3 justify-center">
                    <AlertCircle className="h-10 w-10 animate-bounce" />
                    EMERGENCY SOS
                </DialogTitle>
            </DialogHeader>

            <div className="py-6 flex flex-col items-center text-center gap-4">
                <div className="w-24 h-24 bg-red-200 rounded-full flex items-center justify-center border-4 border-red-400">
                    <UserIcon className="h-12 w-12 text-red-700" />
                </div>
                
                <div className="space-y-1">
                    <h2 className="text-2xl font-bold text-gray-900">{latestAlert.user_name}</h2>
                    <Badge variant="destructive" className="uppercase tracking-widest px-3">
                        {latestAlert.user_role}
                    </Badge>
                </div>

                <div className="w-full bg-white p-4 rounded-xl shadow-inner border border-red-200 space-y-3">
                    <div className="flex items-start gap-3 text-left">
                        <MapPin className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                        <div>
                            <p className="text-xs font-bold text-gray-500 uppercase">Emergency Location</p>
                            <p className="text-sm text-gray-900 font-medium">
                                Coordinates: {latestAlert.location_lat.toFixed(4)}, {latestAlert.location_lng.toFixed(4)}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 w-full mt-2">
                    <Button 
                        variant="outline" 
                        className="border-red-600 text-red-600 hover:bg-red-100 font-bold"
                        onClick={() => {
                            const url = `https://www.google.com/maps?q=${latestAlert.location_lat},${latestAlert.location_lng}`;
                            window.open(url, '_blank');
                        }}
                    >
                        <Navigation className="h-4 w-4 mr-2" />
                        NAVIGATE
                    </Button>
                    <Button 
                        className="bg-red-700 hover:bg-red-800 text-white font-bold"
                        onClick={() => handleResolve(latestAlert.id)}
                    >
                        <BellOff className="h-4 w-4 mr-2" />
                        RESOLVED
                    </Button>
                </div>
            </div>

            <Button 
                variant="ghost" 
                size="icon" 
                className="absolute right-4 top-4 text-red-700 hover:bg-red-100"
                onClick={() => setShowNotification(false)}
            >
                <X className="h-6 w-6" />
            </Button>
        </DialogContent>
    </Dialog>
  );
}
