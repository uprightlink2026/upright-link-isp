"use client";

import React from "react";
import { X, Printer, CheckCircle2, Clock, XCircle } from "lucide-react";
import type { PaymentRecord } from "@/lib/types";
import { formatBdt, formatDateTime } from "@/lib/constants";

interface ReceiptModalProps {
  payment: PaymentRecord | null;
  onClose: () => void;
}

export function ReceiptModal({ payment, onClose }: ReceiptModalProps) {
  if (!payment) return null;
  const status = payment.status || "Verified";
  const isPending = status === "Pending";
  const isRejected = status === "Rejected";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="printable-receipt relative w-full max-w-lg rounded-2xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200 animate-fade-in-up">
        <button
          type="button"
          onClick={onClose}
          className="no-print absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          aria-label="Close receipt"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="flex items-start justify-between border-b border-dashed border-slate-300 pb-5">
          <div className="flex items-center gap-3">
            <img
              src="/images/upright-link-logo.jpg"
              alt="Upright Link"
              className="h-12 w-12 rounded-xl border border-orange-200 object-contain bg-white p-1"
            />
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-[#1e242b]">
                UPRIGHT <span className="text-[#f5820d]">LINK</span>
              </h2>
              <p className="text-xs text-slate-500">Money Receipt / Tax Invoice</p>
              <p className="text-[11px] text-slate-400">Helpline: 01353-046060 · Uprightlink400@gmail.com</p>
            </div>
          </div>
          {isPending ? (
            <div className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-[11px] font-extrabold text-amber-700">
              <Clock className="h-3.5 w-3.5" />
              PENDING VERIFICATION
            </div>
          ) : isRejected ? (
            <div className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-[11px] font-extrabold text-rose-700">
              <XCircle className="h-3.5 w-3.5" />
              NOT RECEIVED
            </div>
          ) : (
            <div className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-extrabold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              PAID
            </div>
          )}
        </div>

        {/* Details */}
        <div className="mt-5 grid grid-cols-2 gap-y-3 gap-x-4 text-sm">
          <div>
            <p className="text-xs text-slate-500">Receipt No</p>
            <p className="font-bold text-slate-900">{payment.receiptNo}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500">Date &amp; Time</p>
            <p className="font-semibold text-slate-800">{formatDateTime(payment.createdAt)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Customer Name</p>
            <p className="font-bold text-slate-900">{payment.customerName}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500">Customer Code / CID</p>
            <p className="font-bold text-[#d96b00]">
              {payment.customerCode} <span className="text-slate-400 font-normal">(CID {payment.cid})</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Package Plan</p>
            <p className="font-semibold text-slate-800">{payment.packageName}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500">Bill Month</p>
            <p className="font-semibold text-slate-800">{payment.billMonth}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Payment Method</p>
            <p className="font-semibold text-slate-800">{payment.method}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500">Transaction ID</p>
            <p className="font-mono text-xs font-bold text-slate-800">{payment.trxId}</p>
          </div>
          {payment.senderPhone ? (
            <div className="col-span-2">
              <p className="text-xs text-slate-500">Sender Number</p>
              <p className="font-mono text-xs font-bold text-slate-800">{payment.senderPhone}</p>
            </div>
          ) : null}
        </div>

        {isPending ? (
          <div className="mt-4 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-800 font-medium">
            Your TrxID is awaiting admin verification. Balance &amp; expiry will update immediately once confirmed as received.
          </div>
        ) : isRejected ? (
          <div className="mt-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800 font-medium">
            Payment marked not received: <strong>{payment.rejectionReason || "TrxID mismatch"}</strong>. Please re-check your TrxID or call 01353-046060.
          </div>
        ) : null}

        {/* Amount Box */}
        <div className="mt-6 rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>{payment.description}</span>
            <span className="font-semibold text-slate-900">{formatBdt(payment.amount)}</span>
          </div>
          {payment.discount > 0 ? (
            <div className="flex items-center justify-between text-xs text-emerald-700">
              <span>Discount Applied</span>
              <span>- {formatBdt(payment.discount)}</span>
            </div>
          ) : null}
          <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
            <span className="text-sm font-bold text-slate-800">
              {isPending ? "Submitted Amount" : isRejected ? "Claimed Amount" : "Total Amount Paid"}
            </span>
            <span className="text-2xl font-extrabold text-[#f5820d]">{formatBdt(payment.amount)}</span>
          </div>
        </div>

        <p className="mt-4 text-center text-[11px] text-slate-400">
          This is a computer-generated receipt from Upright Link ISP Billing Platform.
          Collected via {payment.collectedBy}.
        </p>

        <div className="mt-6 flex gap-3 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#1e242b] py-2.5 text-sm font-bold text-white hover:bg-[#373e47] transition cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
