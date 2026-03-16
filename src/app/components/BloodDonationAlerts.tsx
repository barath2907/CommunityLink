import { useState, useEffect, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { fetchUrgentBloodDonations, acceptBloodDonation } from '../services/api';
import { toast } from 'sonner';
import { Droplet, MapPin, Phone, Hospital, AlertTriangle, CheckCircle, User as UserIcon } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/dialog';

interface BloodDonationAlertsProps {
    region?: string;
}

export default function BloodDonationAlerts({ region }: BloodDonationAlertsProps) {
    const [activeRequests, setActiveRequests] = useState<any[]>([]);
    const [acceptedRequest, setAcceptedRequest] = useState<any | null>(null);

    // Initialize audio for alerts
    useEffect(() => {
        // We will use web audio api for a more reliable beep
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();

        const playBeep = () => {
            try {
                if (audioCtx.state === 'suspended') {
                    audioCtx.resume();
                }
                const oscillator = audioCtx.createOscillator();
                const gainNode = audioCtx.createGain();

                oscillator.type = 'sine';

                // Keep playing intervals over 6 seconds to sound like an alarm (shortened from 10)
                const duration = 6.0;
                const sweepDuration = 0.4;
                const endTime = audioCtx.currentTime + duration;

                let t = audioCtx.currentTime;
                // Schedule repeated alarm pulsing
                while (t < endTime) {
                    oscillator.frequency.setValueAtTime(880, t); // High pitch
                    oscillator.frequency.exponentialRampToValueAtTime(440, t + (sweepDuration / 2)); // Low pitch

                    gainNode.gain.setValueAtTime(0.5, t);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, t + (sweepDuration / 2));
                    t += sweepDuration;
                }

                oscillator.connect(gainNode);
                gainNode.connect(audioCtx.destination);

                oscillator.start(audioCtx.currentTime);
                oscillator.stop(endTime);
            } catch (err) {
                console.error('Audio play failed:', err);
            }
        };

        // Make playBeep available to the component
        (window as any).playEmergencyBeep = playBeep;

        return () => {
            if (audioCtx.state !== 'closed') {
                audioCtx.close();
            }
            delete (window as any).playEmergencyBeep;
        };
    }, []);

    const loadRequests = async () => {
        const requests = await fetchUrgentBloodDonations(region);
        setActiveRequests(requests);
    };

    useEffect(() => {
        loadRequests();

        const subscription = supabase
            .channel('public:app_blood_donations_alerts')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'app_blood_donations' }, (payload) => {
                const newReq = payload.new as any;
                
                // Only alert if it's in the user's region
                if (payload.eventType === 'INSERT' && newReq.status === 'active') {
                    if (!region || newReq.region === region) {
                        // Play sound
                        if ((window as any).playEmergencyBeep) {
                            (window as any).playEmergencyBeep();
                        }

                        // Show Toast
                        toast.error(`EMERGENCY: ${newReq.blood_group} Blood Needed at ${newReq.hospital_name}!`, {
                            duration: 10000,
                            icon: <Droplet className="h-5 w-5 text-red-500 fill-red-500" />
                        });

                        setActiveRequests(prev => [newReq, ...prev]);
                    }
                }
                else if (payload.eventType === 'UPDATE') {
                    if (newReq.status !== 'active') {
                        // Remove fulfilled/cancelled requests
                        setActiveRequests(prev => prev.filter(req => req.id !== newReq.id));
                    } else if (!region || newReq.region === region) {
                        // Update an active request
                        setActiveRequests(prev => prev.map(req => req.id === newReq.id ? newReq : req));
                    }
                }
            })
            .subscribe();

        return () => {
            supabase.removeChannel(subscription);
        };
    }, [region]);

    const handleAccept = async (req: any) => {
        try {
            await acceptBloodDonation(req.id);
            toast.success(`You have accepted the ${req.blood_group} blood request! Thank you for helping.`);
            setAcceptedRequest(req);
        } catch (e) {
            toast.error('Failed to accept request. It might have already been fulfilled.');
        }
    };

    return (
        <>
            {/* Active Requests Overlays */}
            {activeRequests.length > 0 && (
                <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-4 max-w-sm w-full">
                    {activeRequests.map((req) => (
                        <Card key={req.id} className="p-4 border-l-4 border-red-500 shadow-xl bg-white animate-in slide-in-from-right-8 duration-500">
                            <div className="flex justify-between items-start mb-3">
                                <div className="flex items-center gap-2">
                                    <div className="bg-red-100 p-2 rounded-full">
                                        <Droplet className="h-5 w-5 text-red-600 fill-red-600" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-red-700">{req.blood_group} Blood Required</h3>
                                        <span className="text-xs font-semibold uppercase tracking-wider text-red-500 flex items-center gap-1">
                                            <AlertTriangle className="h-3 w-3" />
                                            {req.urgency} Urgency
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2 mb-4 text-sm text-gray-700">
                                <div className="flex items-center gap-2">
                                    <Hospital className="h-4 w-4 text-gray-400" />
                                    <span className="font-medium">{req.hospital_name}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <MapPin className="h-4 w-4 text-gray-400" />
                                    <span>{req.location}</span>
                                </div>
                                {req.units_required > 1 && (
                                    <div className="text-xs font-medium bg-red-50 text-red-600 px-2 py-1 rounded inline-block mt-1">
                                        Needs {req.units_required} Units
                                    </div>
                                )}
                            </div>

                            <Button
                                onClick={() => handleAccept(req)}
                                className="w-full bg-red-600 hover:bg-red-700 text-white shadow-md transition-transform active:scale-95"
                            >
                                <CheckCircle className="mr-2 h-4 w-4" />
                                Accept & View Details
                            </Button>
                        </Card>
                    ))}
                </div>
            )}

            {/* Accepted Details Modal */}
            <Dialog open={!!acceptedRequest} onOpenChange={(open) => !open && setAcceptedRequest(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-green-600 text-xl border-b pb-4">
                            <CheckCircle className="h-6 w-6" />
                            Donation Accepted!
                        </DialogTitle>
                        <DialogDescription className="pt-2 text-base">
                            Thank you for being a hero! Please contact the requester immediately using the details below to coordinate your blood donation.
                        </DialogDescription>
                    </DialogHeader>

                    {acceptedRequest && (
                        <div className="space-y-6 py-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-red-50 p-4 rounded-xl border border-red-100 flex flex-col items-center justify-center">
                                    <Droplet className="h-8 w-8 text-red-600 mb-2 fill-red-600" />
                                    <span className="text-sm text-red-600 font-medium font-bold text-2xl">{acceptedRequest.blood_group}</span>
                                    <span className="text-xs text-red-500 font-semibold">{acceptedRequest.units_required} Unit(s)</span>
                                </div>

                                <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 flex flex-col items-center justify-center text-center">
                                    <AlertTriangle className="h-8 w-8 text-orange-600 mb-2" />
                                    <span className="text-sm text-orange-800 font-bold uppercase tracking-wide">{acceptedRequest.urgency}</span>
                                    <span className="text-xs text-orange-600">Urgency</span>
                                </div>
                            </div>

                            <div className="space-y-4 bg-gray-50 p-5 rounded-xl border border-gray-100">
                                <h4 className="font-semibold text-gray-900 border-b pb-2">Requester Contact Details</h4>

                                <div className="flex items-start gap-3">
                                    <div className="bg-white p-2 rounded-lg shadow-sm">
                                        <UserIcon className="h-5 w-5 text-gray-500" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 font-medium uppercase">Patient/Contact Name</p>
                                        <p className="text-gray-900 font-semibold text-lg">{acceptedRequest.requester_name}</p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <div className="bg-white p-2 rounded-lg shadow-sm">
                                        <Phone className="h-5 w-5 text-green-600" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 font-medium uppercase">Phone Number</p>
                                        <a href={`tel:${acceptedRequest.requester_phone}`} className="text-green-600 font-bold text-xl hover:underline block">
                                            {acceptedRequest.requester_phone}
                                        </a>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4 bg-gray-50 p-5 rounded-xl border border-gray-100">
                                <h4 className="font-semibold text-gray-900 border-b pb-2">Hospital Location</h4>

                                <div className="flex items-start gap-3">
                                    <div className="bg-white p-2 rounded-lg shadow-sm">
                                        <Hospital className="h-5 w-5 text-blue-600" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 font-medium uppercase">Hospital Name</p>
                                        <p className="text-gray-900 font-medium">{acceptedRequest.hospital_name}</p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <div className="bg-white p-2 rounded-lg shadow-sm">
                                        <MapPin className="h-5 w-5 text-red-500" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 font-medium uppercase">Area/City</p>
                                        <p className="text-gray-900 font-medium">{acceptedRequest.location}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="flex justify-end pt-4 border-t">
                        <Button onClick={() => setAcceptedRequest(null)} variant="default">
                            Close
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
