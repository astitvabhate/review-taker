"use client";

import { useState } from "react";

type RestaurantNameSlugFieldsProps = {
  initialName?: string;
  initialSlug?: string;
  nameId: string;
  slugId: string;
};

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

export function RestaurantNameSlugFields({
  initialName = "",
  initialSlug = "",
  nameId,
  slugId
}: RestaurantNameSlugFieldsProps) {
  const [name, setName] = useState(initialName);
  const [slug, setSlug] = useState(initialSlug);

  return (
    <>
      <div className="field">
        <label htmlFor={nameId}>Restaurant name</label>
        <input
          id={nameId}
          className="input"
          name="name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>

      <div className="field">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <label htmlFor={slugId}>Slug</label>
          <button
            className="button button-secondary micro"
            type="button"
            onClick={() => setSlug(slugify(name))}
          >
            Generate from name
          </button>
        </div>
        <input
          id={slugId}
          className="input mono"
          name="slug"
          placeholder="sunset-bistro"
          required
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
        />
      </div>
    </>
  );
}
