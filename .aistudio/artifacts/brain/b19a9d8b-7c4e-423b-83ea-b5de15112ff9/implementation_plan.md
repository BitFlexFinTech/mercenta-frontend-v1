# Mercenta Partners — Master Implementation Plan (Lift Off Programme & Rosetta Parity Included)

## Executive Summary
This finalized blueprint fully integrates **Lift Off | By Mercenta** (our dedicated launch programme for brands new to the Amazon UK 1P channel) and **Rosetta Brands Portal Parity** (VaaS operational standards, real-time retail pulse, TACOS, Buy Box & suppression alerts, and clean Solutions/Services information architecture) alongside all 10 approved Amazon UK categories, WePrep 3PL integration, and UK PO financing.

Mercenta Partners operates on the core principle that **Amazon UK Vendor Central (`1P`) is Mercenta's sole customer** (`"Sold by Amazon"`), and **WePrep is our sole UK 3PL partner**.

---

## 1. The Lift Off Programme (`Lift Off | By Mercenta`)

Unlike our standard **Managed UK Distribution** service (designed for established brands already selling in the UK), **Lift Off** is Mercenta's exclusive opening launch programme specifically engineered for international brands that are new to the Amazon UK 1P channel:
- **The Core Problem Solved**: Normally, Amazon raises purchase orders based on past sales history—leaving a brand-new product stuck at zero orders with no momentum.
- **How Lift Off Works**:
  1. **Large Opening Order (Launch Buy)**: Secures a substantial opening purchase order upfront so the product launches with real stock behind it in WePrep storage and Amazon FCs.
  2. **Requested, Not Waited For**: Bypasses the chicken-and-egg inventory delay by structuring the initial wholesale order directly through Mercenta's established Amazon Vendor Central account.
  3. **Return Rights on Unsold Stock**: Gives brands peace of mind by managing return rights on unsold units at the end of the sell-through window so they aren't written off or left stranded.
  4. **Integrated Advertising & Launch Support**: Bundles Amazon A+ content creation, Brand Store setup, and launch-phase sponsored ad campaigns right from day one.
- **Brand Application Flow**: Brands in their Partner Portal (and Super Admin prospect intake) can view their **Lift Off Eligibility** (evaluated deterministically against category approval, export readiness, and compliance) and apply for the Lift Off launch programme with a single click.

---

## 2. Rosetta Brands Benchmark & Portal Parity

Inspired by Rosetta Brands' benchmarked VaaS (Vendor-as-a-Service) portal standards, Mercenta incorporates:
- **Real-Time Operational Pulse**: MoM/YoY sales velocity, weekday vs. peak demand tracking, and **TACOS** (Total Advertising Cost of Sale) comparing Amazon ad spend against 1P ordered revenue.
- **Buy Box Health & ASIN Suppression Guard**: Instant red-flag alerts when an ASIN loses the Buy Box or gets suppressed in Vendor Central, surfaced instantly in the Partner Portal and Super Admin Today's Action Queue.
- **Stock-Cover & Restock Velocity**: Proactive forecasting beyond Amazon's conservative ceilings, triggering early WePrep replenishment alerts.
- **Collaborative Brand ↔ Ops Workflows**: Shared approval queues for creative assets, A+ content, Vine enrollments, and launch briefs.

---

## 3. Platform Architecture & Unification Summary

1. **Single Backend Database**: All Core, BWS, and Talent operations share one unified backend store, eliminating browser silos.
2. **Global Brand Acquisition & 10-Category Prospecting**: Visual **Category Cards Overview screen** spanning all 10 approved Amazon UK categories (`Home`, `Office Supplies`, `Kitchenware`, `Health & Personal Care`, `Baby Products`, `Consumer Electronics`, `Automotive Accessories`, `Groceries`, `Apparel`, `Beer & Wine`), 100-point scoring, 8-part dossiers, Canadian-style outreach, and **"Sold by Amazon" PDP + A+ Launch Concept Visual Studio**.
3. **Unified Ads Manager with Channel Logos**: 11-channel Live Preview Studio displaying official placement brand logos (`Amazon Store`, `Live Sports`, `Twitch`, `Kindle`, `Prime Video`, `IMDb`, `Whole Foods`, `Amazon Music`, `Fire TV`, `Alexa`, `Wondery`) backed by Amazon Ads API v3 and automated BWS/Talent compliance rules.
4. **UK Purchase Order Financing Partners & Terms (Admin Treasury)**: Active UK directory (TradeRiver, Novuna, Treyd, Teybridge, Bibby, Kriya, Close Brothers, Time Finance, Optimum, TradeBridge, Wayflyer, iwoca; *excluding Stenn*) tied to Model B working-capital routing, strictly hidden from brand sessions.
5. **Authoritative WePrep 3PL Separation**: Amazon SP-API owns POs and invoices; WePrep owns physical Ipswich warehouse stock and receipts.
6. **Production Verification**: Fully typechecked (`tsc --noEmit`), linted, and compiled successfully.
