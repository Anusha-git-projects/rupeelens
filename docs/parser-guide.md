# Parser Guide

Parsers return normalized transaction candidates with raw description, date, amount, direction, reference ID, source type, and payment mode. The pipeline cleans merchant strings, applies rule categorization, detects refunds, detects card payments/transfers, computes a duplicate hash, and stores preview rows in an import batch until confirmation.

Supported MVP inputs: CSV, XLS, XLSX, PDF text extraction, and manual templates. Unknown columns are inferred using common names such as date, description, merchant, debit, credit, amount, type, and reference.

## Image-rendered PDF OCR

RupeeLens first attempts deterministic text extraction. When a PDF has no embedded text, it renders each page at 180 DPI and uses RapidOCR with ONNX Runtime locally.

The OCR parser is layout-aware. For HSBC/OpenText-style bank statements it detects the Date, Transaction Details, Deposits, Withdrawals, and Balance headers, then assigns amounts by column position. Running balances are ignored, deposits become credits, withdrawals become debits, and dates carry across continuation rows and pages.

OCR-derived rows include parser recognition confidence in the transaction confidence calculation. Every OCR batch remains a preview until the user reviews and confirms it. Unsupported image layouts fail visibly and cannot be confirmed as empty imports.

OCR is CPU-intensive and may take several seconds per page. A production serverless deployment should validate function size and execution-duration limits, or move OCR to a dedicated private worker while retaining the same parser contract.