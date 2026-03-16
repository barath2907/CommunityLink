import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { updateFoodDonationStatus } from '../services/api';
import { toast } from 'sonner';
import { MapPin, Utensils, Package, Clock, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/dialog';

interface FoodPickupAlertsProps {
    region: string;
    ngoName: string;
    onPickupAccepted: (donation: any) => void;
}

export default function FoodPickupAlerts({ region, ngoName, onPickupAccepted }: FoodPickupAlertsProps) {
    const [incomingDonation, setIncomingDonation] = useState<any | null>(null);

    useEffect(() => {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();

        const playIncomingBeep = () => {
            try {
                if (audioCtx.state === 'suspended') {
                    audioCtx.resume();
                }
                const oscillator = audioCtx.createOscillator();
                const gainNode = audioCtx.createGain();
                oscillator.type = 'sine';

                const duration = 5.0;
                const beepLength = 0.25;
                const gapLength = 0.15;
                const endTime = audioCtx.currentTime + duration;

                let t = audioCtx.currentTime;
                while (t < endTime) {
                    oscillator.frequency.setValueAtTime(880, t);
                    gainNode.gain.setValueAtTime(0, t);
                    gainNode.gain.linearRampToValueAtTime(0.25, t + 0.05);
                    gainNode.gain.setValueAtTime(0.25, t + beepLength - 0.05);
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

        // Listen for NEW food donations inserted in this region
        const channel = supabase
            .channel(`food-pickup-alerts-${region}`)
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'food_donations',
                filter: `region=eq.${region}`
            }, (payload) => {
                const newDonation = payload.new;
                if (newDonation && newDonation.status === 'available') {
                    setIncomingDonation(newDonation);
                    playIncomingBeep();
                    toast.info('🍲 New food donation available nearby!', { duration: 5000 });
                }
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
            audioCtx.close().catch(() => { });
        };
    }, [region]);

    const handleAccept = async () => {
        if (!incomingDonation) return;
        try {
            await updateFoodDonationStatus(incomingDonation.id, 'picked', ngoName);
            toast.success(`You accepted the pickup from ${incomingDonation.donor_name}!`);
            onPickupAccepted(incomingDonation);
            setIncomingDonation(null);
        } catch (e) {
            toast.error('Failed to accept pickup.');
        }
    };

    const handleDismiss = () => {
        setIncomingDonation(null);
    };

    return (
        <Dialog open={!!incomingDonation} onOpenChange={(open) => {
            if (!open) handleDismiss();
        }}>
            <DialogContent className="sm:max-w-md border-green-500 border-2 shadow-2xl shadow-green-500/20">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-green-600 text-xl border-b pb-4">
                        <Utensils className="h-6 w-6 animate-bounce" />
                        New Food Donation Available!
                    </DialogTitle>
                    <DialogDescription className="pt-2 text-base text-gray-700 font-medium">
                        A donor near you has posted surplus food. Accept the pickup to help deliver it.
                    </DialogDescription>
                </DialogHeader>

                {incomingDonation && (
                    <div className="space-y-4 py-4">
                        <div className="bg-green-50 p-4 rounded-xl border border-green-100 flex flex-col items-center justify-center text-center">
                            <span className="text-sm text-gray-500 font-medium uppercase mb-1">Food Type</span>
                            <span className="text-xl text-gray-900 font-bold">{incomingDonation.food_type}</span>
                            <Badge className="mt-2 bg-green-100 text-green-700 hover:bg-green-100 uppercase">
                                Available for Pickup
                            </Badge>
                        </div>

                        <div className="space-y-3 px-2">
                            <div className="flex items-start gap-3">
                                <Package className="h-5 w-5 text-gray-400 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-xs text-gray-500 font-medium uppercase">Quantity</p>
                                    <p className="text-sm text-gray-900 font-medium">{incomingDonation.quantity}</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <MapPin className="h-5 w-5 text-gray-400 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-xs text-gray-500 font-medium uppercase">Pickup Location</p>
                                    <p className="text-sm text-gray-900 font-medium">{incomingDonation.location || incomingDonation.region}</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <Clock className="h-5 w-5 text-gray-400 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-xs text-gray-500 font-medium uppercase">Available Until</p>
                                    <p className="text-sm text-gray-900 font-medium">
                                        {new Date(incomingDonation.pickup_time).toLocaleString()}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <Utensils className="h-5 w-5 text-gray-400 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-xs text-gray-500 font-medium uppercase">Donor</p>
                                    <p className="text-sm text-gray-900 font-medium">{incomingDonation.donor_name}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <div className="flex gap-3 pt-4 border-t">
                    <Button
                        variant="outline"
                        className="flex-1 border-gray-200 text-gray-600 hover:bg-gray-50"
                        onClick={handleDismiss}
                    >
                        <XCircle className="h-4 w-4 mr-2" />
                        Dismiss
                    </Button>
                    <Button
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white shadow-lg shadow-green-500/30"
                        onClick={handleAccept}
                    >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Accept Pickup
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
