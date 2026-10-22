"use client";

import { useState, useEffect } from "react";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { getAvailableSlots } from "@/app/actions/booking";
import { Loader2, HelpCircle } from "lucide-react";

export function BookingWidget({ specialistId, fee, advanceAmount }: { specialistId: string, fee: number, advanceAmount?: number | null }) {
  const [isSuccess, setIsSuccess] = useState(false);
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [slots, setSlots] = useState<{startTime: string, endTime: string}[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  // Form states
  const [parentName, setParentName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [relationship, setRelationship] = useState("");
  
  const [childName, setChildName] = useState("");
  const [childAge, setChildAge] = useState("");
  const [childGender, setChildGender] = useState("");
  const [reason, setReason] = useState("");
  const [additionalInfo, setAdditionalInfo] = useState("");
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (date) {
      setLoadingSlots(true);
      setSelectedSlot(null);
      getAvailableSlots(specialistId, format(date, "yyyy-MM-dd"))
        .then(res => setSlots(res))
        .catch(() => toast.error("Failed to load slots"))
        .finally(() => setLoadingSlots(false));
    }
  }, [date, specialistId]);

  // Filter out any past slots if the chosen date is today
  const visibleSlots = slots.filter(s => {
    if (!date) return true;
    const selectedDateStr = format(date, "yyyy-MM-dd");
    const now = new Date();
    const istDate = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    if (selectedDateStr < istDate) return false;
    if (selectedDateStr === istDate) {
      const istTime = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });
      return s.startTime > istTime;
    }
    return true;
  });

  const isFormValid = Boolean(
    date &&
    selectedSlot &&
    visibleSlots.some(s => s.startTime === selectedSlot) &&
    parentName.trim().length >= 2 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
    phone.trim().replace(/\D/g, "").length >= 10 &&
    childName.trim().length > 0 &&
    childAge.trim().length > 0 &&
    !isNaN(Number(childAge)) &&
    Number(childAge) >= 0 &&
    Number(childAge) <= 25 &&
    childGender
  );

  const handleCheckout = async () => {
    if (!date || !selectedSlot) {
      toast.error("Please pick a consultation date and time slot first.");
      return;
    }

    const selectedDateStr = format(date, "yyyy-MM-dd");
    const now = new Date();
    const istDate = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const istTime = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });
    if (selectedDateStr < istDate || (selectedDateStr === istDate && selectedSlot <= istTime)) {
      toast.error("The selected time slot has already passed. Please choose an upcoming time slot.");
      setSelectedSlot(null);
      return;
    }

    const trimmedParent = parentName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const cleanPhone = trimmedPhone.replace(/\D/g, "");
    const trimmedRelationship = relationship.trim();
    const trimmedChild = childName.trim();
    const trimmedReason = reason.trim();
    const ageNum = parseInt(childAge, 10);

    if (!trimmedParent || trimmedParent.length < 2) {
      toast.error("Please enter the parent/guardian full name.");
      return;
    }
    if (!cleanPhone || cleanPhone.length < 10) {
      toast.error("Please enter a valid 10-digit phone number.");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      toast.error("Please enter a valid email address.");
      return;
    }
    if (!trimmedChild) {
      toast.error("Please enter the child's name.");
      return;
    }
    if (isNaN(ageNum) || ageNum < 0 || ageNum > 25) {
      toast.error("Please enter a valid child age between 0 and 25.");
      return;
    }
    if (!childGender) {
      toast.error("Please select the child's gender.");
      return;
    }

    setIsSubmitting(true);
    
    try {
      // 1. Load Razorpay script
      const resScript = await loadScript("https://checkout.razorpay.com/v1/checkout.js");
      if (!resScript) {
        toast.error("Razorpay SDK failed to load. Are you online?");
        setIsSubmitting(false);
        return;
      }

      // 2. Call backend to create appointment (and order if backend has secret)
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          specialistId,
          date: format(date, "yyyy-MM-dd"),
          startTime: selectedSlot,
          parentName: trimmedParent,
          email: trimmedEmail,
          phone: cleanPhone,
          relationship: trimmedRelationship || "Parent",
          childName: trimmedChild,
          childAge: ageNum.toString(),
          childGender,
          reason: trimmedReason || "General Consultation",
          additionalInfo: additionalInfo.trim(),
        })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed");

      // 3. Initialize Razorpay Checkout
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID, 
        amount: data.amount,
        currency: data.currency,
        name: "My Lantern",
        description: "Consultation Booking",
        image: "/logo.jpg",
        order_id: data.orderId,
        handler: async function (response: any) {
          try {
            // 4. Verify payment on backend
            const verifyRes = await fetch("/api/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                appointmentId: data.appointmentId,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature
              })
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) {
              throw new Error(verifyData.error || "Payment verification failed");
            }
            toast.success("Booking confirmed successfully!");
            setIsSuccess(true);
          } catch (err: any) {
            toast.error(err.message || "Payment verification failed");
          } finally {
            setIsSubmitting(false);
          }
        },
        modal: {
          ondismiss: function () {
            setIsSubmitting(false);
            toast.info("Payment was cancelled or closed. Appointment is not confirmed.");
          }
        },
        prefill: {
          name: trimmedParent,
          email: trimmedEmail,
          contact: cleanPhone,
        },
        theme: {
          color: "#00A693",
        },
      };

      const paymentObject = new (window as any).Razorpay(options);
      paymentObject.on("payment.failed", function (resp: any) {
        setIsSubmitting(false);
        toast.error("Payment failed: " + (resp.error?.description || "Transaction declined"));
      });
      paymentObject.open();
      
    } catch (e: any) {
      toast.error(e.message || "Checkout failed");
      setIsSubmitting(false);
    }
  };

  const loadScript = (src: string) => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const finalAdvance = advanceAmount || Math.round(fee * 0.25);

  if (isSuccess) {
    return (
      <div className="text-center space-y-4 py-8">
        <div className="w-20 h-20 bg-[#D1FAE5] text-[#047857] rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
        </div>
        <h3 className="text-2xl font-bold text-slate-900">Booking Confirmed!</h3>
        <p className="text-slate-600 text-lg">Your consultation is scheduled for <strong>{date && format(date, "MMMM d, yyyy")}</strong> at <strong>{selectedSlot}</strong>.</p>
        
        <div className="bg-slate-50 p-4 rounded-xl text-sm text-slate-600 flex flex-col gap-2 max-w-sm mx-auto">
          <div className="flex justify-between">
            <span>Total Fee:</span> <strong>₹{fee}</strong>
          </div>
          <div className="flex justify-between text-emerald-700">
            <span>Advance Paid:</span> <strong>₹{finalAdvance}</strong>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2 mt-1">
            <span>Balance due at clinic:</span> <strong>₹{fee - finalAdvance}</strong>
          </div>
        </div>
        
        <p className="text-sm text-slate-500 mt-4">We've sent a confirmation email to {email}.</p>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-[340px_1fr] gap-6 lg:gap-10 items-start">
      {/* LEFT COLUMN: Calendar & Sticky Summary */}
      <div className="lg:sticky lg:top-8 space-y-4">
        <div>
          <Label className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2 block">1. Select Date</Label>
          <div className="border border-slate-100 rounded-xl overflow-hidden bg-white shadow-sm p-2">
            <Calendar
              mode="single"
              selected={date}
              onSelect={setDate}
              disabled={(d) => d < new Date(new Date().setHours(0,0,0,0))}
              className="w-full mx-auto [--cell-size:2.25rem] sm:[--cell-size:2.5rem]"
            />
          </div>
        </div>

        {/* Selected Date Summary */}
        {date && selectedSlot && (
           <div className="bg-[#F0FDF4] border border-[#A7F3D0] rounded-xl p-3 text-sm animate-in fade-in slide-in-from-top-2">
             <p className="text-slate-500 font-medium text-[11px] uppercase tracking-wider mb-1">Selected Time</p>
             <p className="text-[#047857] font-semibold flex items-center gap-2">
               <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
               {format(date, "EEE, MMM d, yyyy")} • {selectedSlot}
             </p>
           </div>
        )}

        <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl text-center flex items-center justify-center gap-2 mt-4">
          <HelpCircle className="w-4 h-4 text-slate-400" />
          <a 
            href="https://wa.me/919061757373?text=Hello%20Little%20Lantern%2C%20I%20need%20help%20with%20booking%20a%20consultation." 
            target="_blank" 
            rel="noreferrer" 
            className="text-[13px] font-medium text-slate-500 hover:text-primary transition-colors"
          >
            Need help? Chat with us
          </a>
        </div>
      </div>

      {/* RIGHT COLUMN: Form & Slots */}
      <div className="space-y-6">
        
        {/* TIME SLOTS */}
        <section>
           <Label className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3 block">
             2. Available Time Slots
           </Label>
           {!date ? (
              <div className="border border-dashed border-slate-200 rounded-xl h-24 flex items-center justify-center text-slate-400 text-sm">
                Pick a date to see times
              </div>
           ) : loadingSlots ? (
              <div className="border border-slate-100 rounded-xl h-24 flex items-center justify-center bg-slate-50">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              </div>
           ) : visibleSlots.length === 0 ? (
              <div className="border border-slate-100 rounded-xl py-6 flex flex-col items-center justify-center bg-slate-50 text-center">
                <span className="text-xl mb-1">😔</span>
                <p className="text-[13px] font-medium text-slate-600">No slots available</p>
                <p className="text-[11px] text-slate-400">Try another date</p>
              </div>
           ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                 {visibleSlots.map(s => (
                   <button
                     type="button"
                     key={s.startTime}
                     onClick={() => setSelectedSlot(s.startTime)}
                     className={`w-full py-2 px-1 rounded-lg text-[13px] font-medium border transition-colors ${
                       selectedSlot === s.startTime
                         ? 'bg-primary text-white border-primary shadow-sm'
                         : 'bg-white text-slate-700 border-slate-200 hover:border-primary/40 hover:bg-primary/5'
                     }`}
                   >
                     {s.startTime}
                   </button>
                 ))}
              </div>
           )}
        </section>

        {/* BOOKING FORM */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleCheckout();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") {
              e.preventDefault();
            }
          }}
          className={`space-y-6 transition-all duration-300 ${(!date || !selectedSlot) ? 'opacity-40 pointer-events-none grayscale-[0.2]' : 'opacity-100'}`}
        >
           
           <section>
              <h3 className="text-[13px] font-semibold text-slate-500 uppercase tracking-widest mb-3 border-b border-slate-100 pb-2">3. Parent Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                 <div className="space-y-1.5">
                   <Label className="text-xs text-slate-600">Parent Name</Label>
                   <Input value={parentName} onChange={e => setParentName(e.target.value)} className="h-10 text-sm rounded-lg" required />
                 </div>
                 <div className="space-y-1.5">
                   <Label className="text-xs text-slate-600">Phone Number</Label>
                   <Input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="h-10 text-sm rounded-lg" required />
                 </div>
                 <div className="space-y-1.5">
                   <Label className="text-xs text-slate-600">Email Address</Label>
                   <Input type="email" value={email} onChange={e => setEmail(e.target.value)} className="h-10 text-sm rounded-lg" required />
                 </div>
                 <div className="space-y-1.5">
                   <Label className="text-xs text-slate-600">Relationship to Child <span className="text-slate-400 font-normal">(Optional)</span></Label>
                   <Input value={relationship} onChange={e => setRelationship(e.target.value)} placeholder="e.g. Mother, Father, Guardian" className="h-10 text-sm rounded-lg" />
                 </div>
              </div>
           </section>

           <section>
              <h3 className="text-[13px] font-semibold text-slate-500 uppercase tracking-widest mb-3 border-b border-slate-100 pb-2">4. Child Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                 <div className="space-y-1.5">
                   <Label className="text-xs text-slate-600">Child Name</Label>
                   <Input value={childName} onChange={e => setChildName(e.target.value)} className="h-10 text-sm rounded-lg" required />
                 </div>
                 <div className="space-y-1.5">
                   <Label className="text-xs text-slate-600">Age</Label>
                   <Input type="number" min="0" max="18" value={childAge} onChange={e => setChildAge(e.target.value)} className="h-10 text-sm rounded-lg" required />
                 </div>
                 <div className="space-y-1.5">
                   <Label className="text-xs text-slate-600">Gender</Label>
                   <select 
                     className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                     value={childGender} 
                     onChange={e => setChildGender(e.target.value)} 
                     required
                   >
                     <option value="" disabled>Select Gender</option>
                     <option value="Male">Male</option>
                     <option value="Female">Female</option>
                     <option value="Other">Other</option>
                     <option value="Prefer not to say">Prefer not to say</option>
                   </select>
                 </div>
                 <div className="space-y-1.5">
                   <Label className="text-xs text-slate-600">Reason for Visit <span className="text-slate-400 font-normal">(Optional)</span></Label>
                   <Input value={reason} onChange={e => setReason(e.target.value)} placeholder="Briefly describe issue (optional)..." className="h-10 text-sm rounded-lg" />
                 </div>
              </div>
           </section>

           {/* STICKY CTA */}
           <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 sticky bottom-4 shadow-[0_4px_20px_rgb(0,0,0,0.05)] z-10">
              <div className="text-sm text-slate-700 text-center sm:text-left w-full sm:w-auto">
                <p>Advance: <strong className="text-slate-900 text-lg">₹{finalAdvance}</strong></p>
                <p className="text-xs text-slate-500">Balance at clinic: ₹{fee - finalAdvance}</p>
              </div>
              <Button 
                type="submit"
                disabled={isSubmitting || !isFormValid}
                className="w-full sm:w-auto px-6 bg-[#00A693] hover:bg-[#047857] text-white font-medium h-12 rounded-lg transition-colors"
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                {isSubmitting ? "Processing..." : `Pay ₹${finalAdvance} & Book`}
              </Button>
           </div>

        </form>

      </div>
    </div>
  );
}
