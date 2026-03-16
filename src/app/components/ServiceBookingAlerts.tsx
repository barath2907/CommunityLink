import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '../../lib/supabase';
import { updateBookingStatus } from '../services/api';
import { toast } from 'sonner';
import { MapPin, Phone, Briefcase, Car, Calendar, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/dialog';

interface ServiceBookingAlertsProps {
    providerId: string;
}

export default function ServiceBookingAlerts({ providerId }: ServiceBookingAlertsProps) {
    const { t, i18n } = useTranslation();
    const [incomingBooking, setIncomingBooking] = useState<any | null>(null);

    // Stop and cleanup speech
    const stopVoiceAlert = useCallback(() => {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
    }, []);

    // Initialize audio for alerts
    useEffect(() => {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();

        const playIncomingBeep = () => {
            try {
                if (audioCtx.state === 'suspended') {
                    audioCtx.resume();
                }
                const oscillator = audioCtx.createOscillator();
                const gainNode = audioCtx.createGain();

                oscillator.type = 'square';

                // Beep for 5 seconds to get attention
                const duration = 5.0;
                const beepLength = 0.2;
                const gapLength = 0.2;
                const endTime = audioCtx.currentTime + duration;

                let t = audioCtx.currentTime;
                // Schedule repeated beeps
                while (t < endTime) {
                    oscillator.frequency.setValueAtTime(600, t); // Mid pitch

                    gainNode.gain.setValueAtTime(0, t);
                    gainNode.gain.linearRampToValueAtTime(0.3, t + 0.05);
                    gainNode.gain.setValueAtTime(0.3, t + beepLength - 0.05);
                    gainNode.gain.linearRampToValueAtTime(0, t + beepLength);

                    t += beepLength + gapLength;
                }

                oscillator.connect(gainNode);
                gainNode.connect(audioCtx.destination);

                oscillator.start(audioCtx.currentTime);
                oscillator.stop(endTime);
            } catch (err) {
                console.error('Audio play failed:', err);
            }
        };

        (window as any).playServiceBeep = playIncomingBeep;

        return () => {
            if (audioCtx.state !== 'closed') {
                audioCtx.close();
            }
            delete (window as any).playServiceBeep;
            stopVoiceAlert();
        };
    }, [stopVoiceAlert]);

    // Voice Alert Logic
    useEffect(() => {
        if (!incomingBooking || !('speechSynthesis' in window)) return;

        const langToLocale: Record<string, string> = {
            'en': 'en-IN',
            'hi': 'hi-IN',
            'ta': 'ta-IN',
            'te': 'te-IN',
            'kn': 'kn-IN',
            'ml': 'ml-IN',
            'mr': 'mr-IN',
            'gu': 'gu-IN',
            'bn': 'bn-IN',
            'pa': 'pa-IN'
        };

        const currentLang = (i18n.language || 'en').split('-')[0];
        const locale = langToLocale[currentLang] || 'en-IN';

        const speakDescription = () => {
            if (!incomingBooking) return;
            
            const message = `${t('common.descCustomer')}: ${incomingBooking.problem_description || incomingBooking.service}`;
            const utterance = new SpeechSynthesisUtterance(message);
            utterance.lang = locale;
            utterance.rate = 0.9; // Slightly slower for clarity
            
            // Loop until booking is no longer pending
            utterance.onend = () => {
                if (incomingBooking) {
                    setTimeout(speakDescription, 1500); // 1.5s gap between repeats
                }
            };

            console.log(`[VoiceAlert] Speaking: "${message}" in ${locale}`);
            window.speechSynthesis.speak(utterance);
        };

        speakDescription();

        return () => {
            stopVoiceAlert();
        };
    }, [incomingBooking, i18n.language, t, stopVoiceAlert]);

    useEffect(() => {
        if (!providerId) return;

        const subscription = supabase
            .channel(`public:app_bookings:provider=${providerId}`)
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'app_bookings'
            }, (payload) => {
                const newBooking = payload.new as any;
                
                // Client-side filtering to bypass Supabase realtime string-format filter bugs
                if (newBooking.provider_id !== providerId) {
                    return;
                }

                if (newBooking.status === 'pending') {
                    // Play sound
                    if ((window as any).playServiceBeep) {
                        (window as any).playServiceBeep();
                    }

                    // Show incoming request modal
                    setIncomingBooking(newBooking);
                }
            })
            .subscribe();

        return () => {
            supabase.removeChannel(subscription);
        };
    }, [providerId]);

    const handleAccept = async () => {
        if (!incomingBooking) return;
        try {
            await updateBookingStatus(incomingBooking.id, 'accepted');
            stopVoiceAlert();
            toast.success(`You have accepted the booking from ${incomingBooking.customer_name}!`);
            setIncomingBooking(null);
            // In a real app, this might trigger a state reload in the parent component
            // We'll rely on the existing refresh buttons/polling or we can trigger a custom event
            window.dispatchEvent(new Event('booking_updated'));
        } catch (e) {
            toast.error('Failed to accept booking. It might have been cancelled.');
        }
    };

    const handleReject = async () => {
        if (!incomingBooking) return;
        try {
            await updateBookingStatus(incomingBooking.id, 'cancelled');
            stopVoiceAlert();
            toast.info(`You rejected the booking from ${incomingBooking.customer_name}.`);
            setIncomingBooking(null);
        } catch (e) {
            toast.error('Failed to reject booking.');
        }
    };

    const isDriver = incomingBooking ? incomingBooking.service.toLowerCase().includes('driver') : false;

    return (
        <Dialog open={!!incomingBooking} onOpenChange={(open) => {
            if (!open) handleReject(); // Reject if they close the modal without accepting
        }}>
            <DialogContent className={`sm:max-w-md border-2 shadow-2xl ${isDriver ? 'border-sky-500 shadow-sky-500/20' : 'border-orange-500 shadow-orange-500/20'}`}>
                <DialogHeader>
                    <DialogTitle className={`flex items-center gap-2 text-xl border-b pb-4 ${isDriver ? 'text-sky-600' : 'text-orange-600'}`}>
                        {isDriver ? <Car className="h-6 w-6 animate-bounce" /> : <Briefcase className="h-6 w-6 animate-bounce" />}
                        Incoming {isDriver ? 'Driver' : 'Service'} Request!
                    </DialogTitle>
                    <DialogDescription className="pt-2 text-base text-gray-700 font-medium">
                        You have a new booking request. Please accept or reject it.
                    </DialogDescription>
                </DialogHeader>

                {incomingBooking && (
                    <div className="space-y-4 py-4">
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 flex flex-col items-center justify-center text-center">
                            <span className="text-sm text-gray-500 font-medium uppercase mb-1">Requested Service</span>
                            <span className="text-xl text-gray-900 font-bold">{incomingBooking.service}</span>
                            <Badge className={`mt-2 uppercase ${isDriver ? 'bg-sky-100 text-sky-700 hover:bg-sky-100' : 'bg-orange-100 text-orange-700 hover:bg-orange-100'}`}>
                                {incomingBooking.booking_type} BOOKING
                            </Badge>
                        </div>

                        <div className="space-y-3 px-2">
                            <div className="flex items-start gap-3">
                                <MapPin className="h-5 w-5 text-gray-400 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-xs text-gray-500 font-medium uppercase">Location</p>
                                    <p className="text-sm text-gray-900 font-medium">{incomingBooking.address}</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <Calendar className="h-5 w-5 text-gray-400 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-xs text-gray-500 font-medium uppercase">Time</p>
                                    <p className="text-sm text-gray-900 font-medium">{incomingBooking.date} at {incomingBooking.time}</p>
                                </div>
                            </div>

                            <div className="flex justify-between items-center bg-green-50 p-3 rounded-lg border border-green-100 mt-4">
                                <span className="text-sm font-semibold text-gray-700">Estimated Pay</span>
                                <span className="text-lg font-bold text-green-700">₹{incomingBooking.total_price}</span>
                            </div>
                        </div>
                    </div>
                )}

                <div className="flex gap-3 pt-4 border-t">
                    <Button
                        variant="outline"
                        className="flex-1 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={handleReject}
                    >
                        <XCircle className="h-4 w-4 mr-2" />
                        Reject
                    </Button>
                    <Button
                        className={`flex-1 text-white shadow-lg ${isDriver ? 'bg-sky-600 hover:bg-sky-700 shadow-sky-500/30' : 'bg-green-600 hover:bg-green-700 shadow-green-500/30'}`}
                        onClick={handleAccept}
                    >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Accept Job
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
