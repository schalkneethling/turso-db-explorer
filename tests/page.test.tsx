import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";

describe("Home page", () => {
  it("renders prompt input area and action button", () => {
    render(<Home />);
    expect(screen.getByText(/turso nl crud explorer/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/update status to shipped/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /parse and run/i })).toBeInTheDocument();
  });

  it("shows validation error when missing inputs", async () => {
    render(<Home />);
    fireEvent.click(screen.getByRole("button", { name: /parse and run/i }));
    expect(await screen.findByText(/select a table and enter a request/i)).toBeInTheDocument();
  });
});
