import React from "react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8fc]">
      <PublicNavbar />
      <main className="flex-1 mx-auto max-w-4xl w-full px-4 py-14 sm:px-6">
        <div className="rounded-3xl bg-white border border-slate-200 p-8 sm:p-10 shadow-sm space-y-6">
          <div>
            <span className="inline-flex rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#d96b00]">
              Upright Link Policies
            </span>
            <h1 className="mt-3 text-3xl font-extrabold text-[#1e242b]">
              Privacy Policy &amp; Service Terms
            </h1>
            <p className="mt-1 text-xs text-slate-500">Effective Date: January 1, 2027</p>
          </div>

          <section className="space-y-2 text-sm text-slate-600 leading-relaxed">
            <h2 className="text-lg font-extrabold text-[#1e242b]">1. Subscriber Information</h2>
            <p>
              Upright Link collects basic subscriber contact and installation details (name, phone number, installation address, selected package, and billing cycle) solely to provision broadband service, generate monthly invoices, send SMS expiry notifications, and deliver technical support.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-600 leading-relaxed">
            <h2 className="text-lg font-extrabold text-[#1e242b]">2. Online Payments &amp; Security</h2>
            <p>
              Digital payments made through bKash, Nagad, Rocket, Upay, TallyPay QR, or SSLCommerz are processed securely through authorized gateways. Upright Link never stores your mobile banking PINs or card CVV codes.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-600 leading-relaxed">
            <h2 className="text-lg font-extrabold text-[#1e242b]">3. Billing Cycles &amp; Reconnection</h2>
            <p>
              Bills are issued according to each subscriber&apos;s assigned billing cycle date (1st–28th). Expired lines can be reactivated automatically after clearing outstanding dues through the Quick Pay portal or Customer Self-Care Portal.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-600 leading-relaxed">
            <h2 className="text-lg font-extrabold text-[#1e242b]">4. Contact &amp; Grievance Desk</h2>
            <p>
              For data privacy inquiries or account updates, contact Upright Link at <strong>Uprightlink400@gmail.com</strong> or call <strong>01353-046060</strong>.
            </p>
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
