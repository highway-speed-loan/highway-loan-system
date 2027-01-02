package com.highspeedloan.backend.payment;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.security.Principal;
import java.time.LocalDate;
import java.util.*;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

@SecurityRequirement(name = "bearerAuth")
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyRole('OWNER','STAFF')")
class PaymentController {
    private final PaymentService service;
    private final Ledger ledger;

    PaymentController(PaymentService service, Ledger ledger) {
        this.service = service;
        this.ledger = ledger;
    }

    public record Input(@NotBlank @Size(max = 32) String loanId,
                        @NotNull @Positive @Digits(integer = 10, fraction = 2) BigDecimal amount,
                        @NotBlank String method) {}

    @GetMapping("/payments")
    @Operation(summary = "Search collections and totals by Colombo date, method and reference or borrower")
    public Ledger.Summary payments(@RequestParam(required = false) String search,
            @RequestParam(required = false) LocalDate date, @RequestParam(required = false) String method) {
        return ledger.summary(search, date, method);
    }

    @PostMapping("/payments")
    @Operation(summary = "Record Cash or Bank transfer, allocating oldest unpaid installments first",
            description = "Reuse Idempotency-Key for retries. Returns 201 on creation, 200 on replay, 409 on conflict.")
    public ResponseEntity<Ledger.Entry> collect(@Valid @RequestBody Input input,
            @RequestHeader(value = "Idempotency-Key", required = false) String key, Principal principal) {
        var result = service.record(input, key, principal.getName());
        return ResponseEntity.status(result.created() ? 201 : 200).body(result.entry());
    }

    @GetMapping("/receipts")
    @Operation(summary = "List original receipt snapshots, newest first")
    public List<Ledger.Entry> receipts(@RequestParam(required = false) String search,
            @RequestParam(required = false) LocalDate date, @RequestParam(required = false) String method) {
        return ledger.list(search, date, method);
    }

    @GetMapping("/receipts/{receiptId}")
    @Operation(summary = "Read an original receipt without requesting a copy")
    public Ledger.Entry receipt(@PathVariable String receiptId) {
        return ledger.receipt(receiptId);
    }

    @PostMapping("/receipts/{receiptId}/reprint")
    @Operation(summary = "Issue a numbered copy and audit the authenticated operator")
    public Ledger.Entry reprint(@PathVariable String receiptId, Principal principal, HttpServletRequest request) {
        return service.reprint(receiptId, principal.getName(), request);
    }

    @ExceptionHandler(NoSuchElementException.class)
    ProblemDetail missing(NoSuchElementException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(IllegalStateException.class)
    ProblemDetail conflict(IllegalStateException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }

    @ExceptionHandler({MethodArgumentTypeMismatchException.class, HttpMessageNotReadableException.class})
    ProblemDetail invalid() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Invalid date or payment payload");
    }

    @ExceptionHandler(ResponseStatusException.class)
    ProblemDetail status(ResponseStatusException ex) {
        return ex.getBody();
    }
}
