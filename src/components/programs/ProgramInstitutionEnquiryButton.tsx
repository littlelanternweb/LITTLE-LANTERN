"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Building2 } from "lucide-react";
import { InstitutionEnquiryForm } from "./InstitutionEnquiryForm";

export function ProgramInstitutionEnquiryButton({
  programId,
  programTitle,
}: {
  programId: string;
  programTitle: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full border-primary/30 text-primary hover:bg-primary/5 rounded-xl h-11 font-medium">
          <Building2 className="w-4 h-4 mr-2" />
          Enquire for School / Institution
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary" />
            Institution Program Booking Enquiry
          </DialogTitle>
        </DialogHeader>
        <div className="mt-2">
          <InstitutionEnquiryForm
            defaultProgramId={programId}
            defaultProgramTitle={programTitle}
            compact
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
