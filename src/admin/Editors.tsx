import { useState, type ChangeEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowDown, ArrowUp, ImagePlus, Search, Upload, X } from "lucide-react";
import { catalogFor, groups, imagePosition, type Category, type Content, type Photo } from "@/content/store";
import { request, errorMessage, type Asset } from "./api";

type Edit = (content: (current: Content) => Content) => void;
type Pick = (choose: (images: Asset[]) => void, multiple?: boolean) => void;

export function MediaLibrary({ assets, onUpload, multiple = false, onChoose }: {
  assets: Asset[];
  onUpload: (assets: Asset[]) => void;
  multiple?: boolean;
  onChoose?: (assets: Asset[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(36);
  const [selected, setSelected] = useState<Asset[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const filtered = assets.filter(asset => (asset.name + " " + asset.src).toLowerCase().includes(query.trim().toLowerCase()));

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!files.length) return;
    setBusy(true);
    setStatus("");
    const uploaded: Asset[] = [];
    const errors: string[] = [];
    for (const file of files) {
      try {
        const asset = await request<Asset>("/media?name=" + encodeURIComponent(file.name), {
          method: "POST", body: file, headers: { "Content-Type": "application/octet-stream" },
        });
        uploaded.push(asset);
      } catch (error) {
        errors.push(file.name + " • " + errorMessage(error));
      }
    }
    if (uploaded.length) {
      onUpload(uploaded);
      setQuery("");
      if (onChoose) setSelected(current => multiple ? [...current, ...uploaded] : uploaded.slice(-1));
    }
    const messages = uploaded.length ? [uploaded.length + " uploaded.", ...errors] : errors;
    setStatus(messages.join(" "));
    setBusy(false);
  }

  function select(asset: Asset) {
    if (!multiple) setSelected([asset]);
    else setSelected(current => current.some(item => item.src === asset.src)
      ? current.filter(item => item.src !== asset.src) : [...current, asset]);
  }

  return (
    <div className="admin-library">
      <div className="admin-bar">
        <label className="admin-search"><Search size={17} aria-hidden="true" />
          <input type="search" placeholder="Search the image library" aria-label="Search the image library"
            value={query} onChange={event => { setQuery(event.target.value); setLimit(36); }} />
        </label>
        <label className="admin-button admin-upload"><Upload size={16} aria-hidden="true" />
          {busy ? "Uploading…" : "Upload images"}
          <input type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/x-icon,.ico"
            multiple disabled={busy} onChange={upload} />
        </label>
      </div>
      {status && <p className="admin-notice" role="status">{status}</p>}
      <p className="admin-muted">{filtered.length} {filtered.length === 1 ? "image" : "images"}</p>
      <div className="admin-media-grid">
        {filtered.slice(0, limit).map(asset => onChoose ? (
          <button type="button" key={asset.src} className="admin-tile"
            aria-pressed={selected.some(item => item.src === asset.src)} onClick={() => select(asset)}>
            <img src={asset.src} alt="" loading="lazy" /><span title={asset.name}>{asset.name}</span>
          </button>
        ) : (
          <figure className="admin-tile" key={asset.src}>
            <a href={asset.src} target="_blank" rel="noreferrer" aria-label={"Open " + asset.name}><img src={asset.src} alt="" loading="lazy" /></a>
            <figcaption title={asset.name}>{asset.name}</figcaption>
          </figure>
        ))}
      </div>
      <div className="admin-bar">
        {filtered.length > limit && <button type="button" className="admin-button" onClick={() => setLimit(limit + 36)}>Show more images</button>}
        {onChoose && <button type="button" className="admin-button admin-primary" disabled={!selected.length || busy}
          onClick={() => onChoose(selected)}>{multiple ? "Add selected images" : "Use selected image"}{selected.length > 1 ? " (" + selected.length + ")" : ""}</button>}
      </div>
    </div>
  );
}

export function MediaDialog({ assets, onUpload, selection, onClose }: {
  assets: Asset[];
  onUpload: (assets: Asset[]) => void;
  selection: { choose: (images: Asset[]) => void; multiple?: boolean } | null;
  onClose: () => void;
}) {
  return (
    <Dialog.Root open={!!selection} onOpenChange={open => { if (!open) onClose(); }}>
      {selection && <Dialog.Portal>
        <Dialog.Overlay className="admin-dialog-overlay" />
        <Dialog.Content className="admin-dialog admin-theme" aria-describedby={undefined}>
          <div className="admin-bar"><Dialog.Title>Choose {selection.multiple ? "images" : "an image"}</Dialog.Title>
            <Dialog.Close className="admin-icon-button" aria-label="Close image library"><X size={20} /></Dialog.Close>
          </div>
          <MediaLibrary assets={assets} onUpload={onUpload} multiple={selection.multiple}
            onChoose={chosen => { selection.choose(chosen); onClose(); }} />
        </Dialog.Content>
      </Dialog.Portal>}
    </Dialog.Root>
  );
}

function PhotoControls({ value, onChange, pick, allowClear, fit = "cover" }: {
  value: Photo; onChange: (photo: Photo) => void; pick: Pick; allowClear?: boolean; fit?: "contain" | "cover";
}) {
  return (
    <div className="admin-photo">
      <div className="admin-photo-preview">
        {value.src ? <img src={value.src} alt={value.alt} style={{ ...imagePosition(value), objectFit: fit }} loading="lazy" /> : <ImagePlus size={26} aria-hidden="true" />}
      </div>
      <div className="admin-stack">
        <div className="admin-bar">
          <button type="button" className="admin-button" onClick={() => pick(([asset]) => onChange({ ...value, src: asset.src }))}>{value.src ? "Replace image" : "Choose image"}</button>
          {allowClear && !!value.src && <button type="button" className="admin-button" onClick={() => onChange({ ...value, src: "" })}>Clear</button>}
        </div>
        <label>Alt text<input value={value.alt} maxLength={1000} onChange={event => onChange({ ...value, alt: event.target.value })} /></label>
        {fit === "cover" && value.src && <div className="admin-ranges">
          <label>Horizontal position <output>{value.x}%</output><input type="range" min="0" max="100" value={value.x}
            onChange={event => onChange({ ...value, x: Number(event.target.value) })} /></label>
          <label>Vertical position <output>{value.y}%</output><input type="range" min="0" max="100" value={value.y}
            onChange={event => onChange({ ...value, y: Number(event.target.value) })} /></label>
        </div>}
      </div>
    </div>
  );
}

const areas = Array.from(new Set(groups.map(group => group.area)));

export function SiteEditor({ content, edit, pick }: { content: Content; edit: Edit; pick: Pick }) {
  const [area, setArea] = useState("Home");
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const available = groups.filter(group => search
    ? [group.area, group.name, ...Object.entries(group.text ?? {}).flatMap(([key, field]) =>
      [field.label, content.text[group.id + "." + key] ?? field.value]), ...Object.values(group.images ?? {}).map(field => field.label)]
      .some(value => value.toLowerCase().includes(search))
    : group.area === area);

  return (
    <div className="admin-site-editor">
      <aside className="admin-areas" aria-label="Page and site sections">
        <label className="admin-search"><Search size={17} aria-hidden="true" />
          <input type="search" aria-label="Find site content" placeholder="Find site content" value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        {areas.map(name => <button type="button" key={name} aria-pressed={!search && area === name} onClick={() => { setArea(name); setQuery(""); }}>{name}</button>)}
      </aside>
      <div className="admin-editor-fields">
        <h2>{search ? "Search results" : area}</h2>
        {!available.length && <p>No matching fields.</p>}
        {available.map(group => {
          const isHidden = content.hidden.includes(group.id);
          return (
            <section className="admin-card" key={group.id}>
              <div className="admin-bar">
                <h3>{search ? group.area + " / " + group.name : group.name}</h3>
                {group.hide && <label className="admin-check">
                  <input type="checkbox" checked={isHidden} onChange={event => {
                    const hide = event.target.checked;
                    edit(state => ({ ...state, hidden: hide ? [...state.hidden, group.id] : state.hidden.filter(id => id !== group.id) }));
                  }} /> Hide on website
                </label>}
              </div>
              {Object.entries(group.text ?? {}).map(([key, field]) => {
                const id = group.id + "." + key;
                const value = content.text[id] ?? field.value;
                const onChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
                  const next = event.target.value;
                  edit(state => ({ ...state, text: { ...state.text, [id]: next } }));
                };
                return <label className="admin-content-label" key={id}>{field.label}
                  {field.format === "instagram-url" ? <input type="url" placeholder="https://www.instagram.com/…" maxLength={2000} value={value} onChange={onChange} />
                    : field.value.length > 100 ? <textarea rows={3} maxLength={16000} value={value} onChange={onChange} />
                    : <input value={value} maxLength={16000} onChange={onChange} />}
                </label>;
              })}
              {Object.entries(group.images ?? {}).map(([key, field]) => {
                const id = group.id + "." + key;
                return <fieldset className="admin-image-field" key={id}>
                  <legend>{field.label}</legend>
                  <PhotoControls value={content.images[id] ?? field.value} pick={pick} allowClear={!field.value.src || key === "shareImage"}
                    fit={group.id === "brand" || key === "shareImage" ? "contain" : "cover"}
                    onChange={next => edit(state => ({ ...state, images: { ...state.images, [id]: next } }))} />
                  {content.images[id] && <button type="button" className="admin-button" onClick={() => edit(state => {
                    const images = { ...state.images };
                    delete images[id];
                    return { ...state, images };
                  })}>Reset image</button>}
                </fieldset>;
              })}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function move<T>(items: T[], from: number, to: number) {
  if (to < 0 || to >= items.length) return items;
  const reordered = [...items];
  [reordered[to], reordered[from]] = [reordered[from], reordered[to]];
  return reordered;
}

export function CatalogEditor({ content, edit, pick }: { content: Content; edit: Edit; pick: Pick }) {
  const categories = catalogFor(content);
  const [selected, setSelected] = useState(categories[0]?.key);
  const [name, setName] = useState("");
  const category = categories.find(item => item.key === selected) ?? categories[0];
  const index = categories.indexOf(category);

  function change(update: (current: Category) => Category) {
    edit(state => ({ ...state, categories: catalogFor(state).map(item => item.key === category.key ? update(item) : item) }));
  }

  function addCategory() {
    const label = name.trim();
    if (!label) return;
    const slug = label.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "category";
    let key = slug;
    let suffix = 2;
    while (categories.some(item => item.key.toLowerCase() === key)) key = slug + "-" + suffix++;
    edit(state => ({ ...state, categories: [...catalogFor(state), { key, label, images: [] }] }));
    setSelected(key);
    setName("");
  }

  return (
    <div className="admin-site-editor">
      <aside className="admin-areas" aria-label="Catalog categories">
        <form className="admin-stack" onSubmit={event => { event.preventDefault(); addCategory(); }}>
          <label>New category<input value={name} maxLength={160} onChange={event => setName(event.target.value)} required /></label>
          <button className="admin-button" type="submit">Add category</button>
        </form>
        {categories.map(item => <button type="button" key={item.key} aria-pressed={item.key === category?.key}
          onClick={() => setSelected(item.key)}>{item.label}</button>)}
      </aside>
      <div className="admin-editor-fields">
        <h2>{category?.label || "Categories"}</h2>
        {category && <>
          <section className="admin-card">
            <label>Category name<input maxLength={160} value={category.label} onChange={event => {
              const label = event.target.value;
              change(current => ({ ...current, label }));
            }} /></label>
            <div className="admin-bar">
              <label className="admin-check"><input type="checkbox" checked={!!category.hidden} onChange={event => {
                const hidden = event.target.checked;
                change(current => ({ ...current, hidden }));
              }} /> Hide category</label>
              <button type="button" className="admin-button" disabled={index <= 0}
                onClick={() => edit(state => ({ ...state, categories: move(catalogFor(state), index, index - 1) }))}><ArrowUp size={16} /> Category</button>
              <button type="button" className="admin-button" disabled={index >= categories.length - 1}
                onClick={() => edit(state => ({ ...state, categories: move(catalogFor(state), index, index + 1) }))}><ArrowDown size={16} /> Category</button>
              <button type="button" className="admin-button admin-primary" onClick={() => pick(assets => {
                change(current => ({ ...current, images: [...current.images, ...assets.map(asset => ({
                  id: crypto.randomUUID(), src: asset.src, alt: asset.name, title: asset.name.replace(/\.[^.]+$/, ""), x: 50, y: 50,
                }))] }));
              }, true)}><ImagePlus size={17} /> Add images</button>
            </div>
          </section>
          {!category.images.length && <p className="admin-muted">Add an image to show this category on the website.</p>}
          {category.images.map((image, position) => {
            const updating = (update: (current: typeof image) => typeof image) =>
              change(current => ({ ...current, images: current.images.map(item => item.id === image.id ? update(item) : item) }));
            return (
              <details className="admin-card admin-catalog-image" key={image.id}>
                <summary><img src={image.thumbnail || image.src} alt="" style={imagePosition(image)} loading="lazy" />
                  <span>{image.title || image.alt || "Untitled image"}</span>
                  {category.coverId === image.id && <small>Category cover</small>}
                </summary>
                <div className="admin-stack">
                  <label>Title<input value={image.title} maxLength={1000} onChange={event => {
                    const title = event.target.value;
                    updating(item => ({ ...item, title }));
                  }} /></label>
                  <PhotoControls value={image} pick={pick} onChange={photo => updating(item => ({ ...item, ...photo }))} />
                  {!!image.thumbnail && <p className="admin-thumbnail"><img src={image.thumbnail} alt="" style={imagePosition(image)} /> Custom thumbnail</p>}
                  <div className="admin-bar">
                    <button type="button" className="admin-button" onClick={() => pick(([asset]) => updating(item => ({ ...item, thumbnail: asset.src })))}>
                      {image.thumbnail ? "Replace thumbnail" : "Choose thumbnail"}
                    </button>
                    {image.thumbnail && <button type="button" className="admin-button" onClick={() => updating(item => ({ ...item, thumbnail: undefined }))}>Use original thumbnail</button>}
                    <button type="button" className="admin-button" onClick={() => change(current => ({ ...current, coverId: current.coverId === image.id ? undefined : image.id }))}>
                      {category.coverId === image.id ? "Clear category cover" : "Use as category cover"}
                    </button>
                    <button type="button" className="admin-icon-button" aria-label="Move image up" disabled={position === 0}
                      onClick={() => change(current => ({ ...current, images: move(current.images, position, position - 1) }))}><ArrowUp size={17} /></button>
                    <button type="button" className="admin-icon-button" aria-label="Move image down" disabled={position === category.images.length - 1}
                      onClick={() => change(current => ({ ...current, images: move(current.images, position, position + 1) }))}><ArrowDown size={17} /></button>
                    <button type="button" className="admin-button admin-danger" onClick={() => change(current => ({
                      ...current, images: current.images.filter(item => item.id !== image.id),
                      coverId: current.coverId === image.id ? undefined : current.coverId,
                    }))}>Remove from category</button>
                  </div>
                </div>
              </details>
            );
          })}
        </>}
      </div>
    </div>
  );
}
