"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, CheckCircle2, Ticket, ShieldCheck } from "lucide-react";

interface Props {
  programId: string;
  title: string;
  fee: number;
  availableSeats: number;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && (window as any).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function ProgramBookingWidget({ programId, title, fee, availableSeats }: Props) {
  const [participantName, setParticipantName] = useState("");
  const [parentName, setParentName] = useState("");
  const [age, setAge] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [seatsBooked, setSeatsBooked] = useState(1);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedBookingId, setConfirmedBookingId] = useState<string | null>(null);
  const [remainingSeats, setRemainingSeats] = useState(availableSeats);

  const totalAmount = fee * seatsBooked;
  const maxSelectableSeats = Math.max(1, Math.min(10, remainingSeats));

  const isFormValid = Boolean(
    remainingSeats > 0 &&
      participantName.trim().length >= 2 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
      phone.replace(/\D/g, "").length >= 10
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/programs/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programId,
          participantName: participantName.trim(),
          parentName: parentName.trim(),
          age: age.trim() || null,
          email: email.trim(),
          phone: phone.trim(),
          seatsBooked,
          notes: notes.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to initiate booking");

      if (data.freeBooking || data.mock) {
        if (data.mock) {
          const verifyRes = await fetch("/api/programs/verify-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              bookingId: data.bookingId,
              razorpay_order_id: data.orderId,
            }),
          });
          if (!verifyRes.ok) throw new Error("Failed to confirm registration");
        }
        setRemainingSeats((prev) => Math.max(0, prev - seatsBooked));
        setConfirmedBookingId(data.bookingId);
        toast.success("Program registration confirmed!");
        setIsSubmitting(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        throw new Error("Could not load Razorpay payment gateway. Please try again.");
      }

      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: data.amount,
        currency: "INR",
        name: "My Lantern",
        description: `Program: ${title}`,
        image: "/logo.jpg",
        order_id: data.orderId,
        handler: async function (response: any) {
          try {
            const verifyRes = await fetch("/api/programs/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                bookingId: data.bookingId,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) throw new Error(verifyData.error || "Payment verification failed");

            setRemainingSeats((prev) => Math.max(0, prev - seatsBooked));
            setConfirmedBookingId(data.bookingId);
            toast.success("Payment verified & registration confirmed!");
          } catch (err: any) {
            toast.error(err.message || "Payment verification failed");
          } finally {
            setIsSubmitting(false);
          }
        },
        modal: {
          ondismiss: function () {
            setIsSubmitting(false);
            toast.info("Payment cancelled. Registration is not confirmed.");
          },
        },
        prefill: {
          name: parentName.trim() || participantName.trim(),
          email: email.trim(),
          contact: phone.replace(/\D/g, ""),
        },
        theme: { color: "#00A693" },
      };

      const paymentObject = new (window as any).Razorpay(options);
      paymentObject.on("payment.failed", function (resp: any) {
        setIsSubmitting(false);
        toast.error("Payment failed: " + (resp.error?.description || "Transaction declined"));
      });
      paymentObject.open();
    } catch (error: any) {
      toast.error(error.message || "Registration failed");
      setIsSubmitting(false);
    }
  };

  if (confirmedBookingId) {
    return (
      <div className="bg-white rounded-2xl border border-emerald-200 p-6 sm:p-8 shadow-sm text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-slate-900">Registration Confirmed!</h3>
        <p className="text-sm text-slate-600 leading-relaxed">
          Thank you, <strong>{parentName || participantName}</strong>. Your booking for{" "}
          <strong>{title}</strong> ({seatsBooked} seat{seatsBooked > 1 ? "s" : ""}) is confirmed.
        </p>
        <div className="bg-slate-50 rounded-xl p-4 text-left text-xs space-y-2 border border-slate-100">
          <div className="flex justify-between">
            <span className="text-slate-500">Booking ID</span>
            <span className="font-mono font-semibold text-slate-900">{confirmedBookingId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Participant</span>
            <span className="font-semibold text-slate-900">{participantName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Amount</span>
            <span className="font-semibold text-emerald-700">{totalAmount === 0 ? "Free" : `₹${totalAmount}`}</span>
          </div>
        </div>
        <p className="text-xs text-slate-500">A confirmation email has been sent to {email}.</p>
        <div className="pt-2 flex flex-col gap-2">
          <Button asChild className="w-full bg-primary hover:bg-primary/90 text-white">
            <Link href="/programs">Browse More Programs</Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="text-xs text-slate-500"
            onClick={() => {
              setConfirmedBookingId(null);
              setParticipantName("");
              setNotes("");
            }}
          >
            Register Another Participant
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
        <div>
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Ticket className="w-5 h-5 text-primary" />
            Program Registration
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Reserve your seat instantly</p>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-400">Fee / seat</div>
          <div className="text-xl font-bold text-primary">{fee === 0 ? "Free" : `₹${fee}`}</div>
        </div>
      </div>

      {remainingSeats <= 0 ? (
        <div className="py-8 text-center space-y-3">
          <p className="font-semibold text-red-600">All seats for this program are currently booked.</p>
          <p className="text-xs text-slate-500">Please contact us on +91 90617 57373 for waitlist availability.</p>
          <Button asChild variant="outline" className="mt-2">
            <a href="https://wa.me/919061757373" target="_blank" rel="noopener noreferrer">
              Enquire on WhatsApp
            </a>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="participantName">Participant / Child Full Name *</Label>
            <Input
              id="participantName"
              value={participantName}
              onChange={(e) => setParticipantName(e.target.value)}
              placeholder="Enter participant name"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="parentName">Parent / Guardian Name</Label>
              <Input
                id="parentName"
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                placeholder="Optional for adults"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="age">Age (Years)</Label>
              <Input
                id="age"
                type="number"
                min={1}
                max={99}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 8"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Email Address *</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone / WhatsApp *</Label>
              <Input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="seats">Number of Seats</Label>
              <select
                id="seats"
                value={seatsBooked}
                onChange={(e) => setSeatsBooked(parseInt(e.target.value, 10) || 1)}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {Array.from({ length: maxSelectableSeats }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "Seat" : "Seats"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="notes">Notes / Special Requirements</Label>
            <textarea
              id="notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any learning needs, questions, or preferences..."
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>

          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Seats Available</span>
              <span className="font-semibold text-emerald-700">{remainingSeats} left</span>
            </div>
            <div className="flex justify-between font-bold text-slate-900 text-base pt-1 border-t border-slate-200/70">
              <span>Total Payable</span>
              <span>{totalAmount === 0 ? "Free" : `₹${totalAmount}`}</span>
            </div>
          </div>

          <Button
            type="submit"
            disabled={!isFormValid || isSubmitting}
            className="w-full bg-primary hover:bg-primary/90 text-white h-11 text-sm font-semibold rounded-xl"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : totalAmount === 0 ? (
              "Confirm Free Registration"
            ) : (
              `Pay ₹${totalAmount} & Register`
            )}
          </Button>

          <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
            Instant confirmation synced with My Lantern Centre
          </p>
        </form>
      )}
    </div>
  );
}
