import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { toast } from "sonner";
import { createBloodDonation } from "../services/api";
import { Droplet, AlertTriangle } from "lucide-react";

interface BloodDonationFormProps {
  region?: string;
  requester_id?: string;
  requester_role?: string;
}

export default function BloodDonationForm({ region = "Chennai", requester_id, requester_role }: BloodDonationFormProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    requester_name: "",
    requester_phone: "",
    blood_group: "",
    location: "",
    hospital_name: "",
    urgency: "high",
    units_required: 1,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };

  const handleSelectChange = (key: string, value: string) => {
    setFormData({ ...formData, [key]: value });
  };

  const handleSubmit = async () => {
    if (!formData.requester_name || !formData.requester_phone || !formData.blood_group || !formData.hospital_name || !formData.location) {
      toast.error("Please fill all required fields");
      return;
    }

    setIsSubmitting(true);
    try {
      await createBloodDonation({
        ...formData,
        units_required: Number(formData.units_required),
        region,
        requester_id,
        requester_role
      });
      toast.success("Emergency Blood Request Sent!");
      setOpen(false);
      setFormData({
        requester_name: "",
        requester_phone: "",
        blood_group: "",
        location: "",
        hospital_name: "",
        urgency: "high",
        units_required: 1,
      });
    } catch (e: any) {
      toast.error("Failed to send request.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-red-600 hover:bg-red-700 text-white gap-2 shadow-sm rounded-xl">
          <Droplet className="h-5 w-5 fill-red-100" />
          Request Blood Urgently
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <AlertTriangle className="h-5 w-5" />
            Emergency Blood Request
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="requester_name">Patient/Requester Name *</Label>
              <Input id="requester_name" value={formData.requester_name} onChange={handleChange} placeholder="John Doe" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="requester_phone">Contact Number *</Label>
              <Input id="requester_phone" type="tel" value={formData.requester_phone} onChange={handleChange} placeholder="+91..." />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Blood Group *</Label>
              <Select value={formData.blood_group} onValueChange={(v) => handleSelectChange("blood_group", v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map(bg => (
                    <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="units_required">Units Needed *</Label>
              <Input id="units_required" type="number" min={1} value={formData.units_required} onChange={handleChange} />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="hospital_name">Hospital Name *</Label>
            <Input id="hospital_name" value={formData.hospital_name} onChange={handleChange} placeholder="e.g. Apollo Hospital" />
          </div>

          <div className="space-y-1">
            <Label htmlFor="location">City/Area Location *</Label>
            <Input id="location" value={formData.location} onChange={handleChange} placeholder="e.g. T Nagar, Chennai" />
          </div>

          <div className="space-y-1">
            <Label>Urgency Level</Label>
            <Select value={formData.urgency} onValueChange={(v) => handleSelectChange("urgency", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="high">High (Within 24 Hours)</SelectItem>
                <SelectItem value="critical">Critical (Immediate)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button 
            onClick={handleSubmit} 
            disabled={isSubmitting}
            className="w-full bg-red-600 hover:bg-red-700 mt-4"
          >
            {isSubmitting ? "Sending Alert..." : "Broadcast Emergency Alert"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
