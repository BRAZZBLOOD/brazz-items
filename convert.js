// BRAZZ Item Database - turns the mod's All_Items.json into the small data.json the website uses.
// Works in the browser (update.html) and in Node (node convert.js All_Items.json data.json).
(function (root) {
  // Text lists the website rebuilds itself from the clickable links, so they are left out
  var DROP = {
    "Category": 1, "Classname": 1, "Name": 1, "From Mod": 1, "Description": 1,
    "Fits_On": 1, "Takes_By_Slot": 1,
    "Attachments By Slot": 1, "Attachment Slots": 1, "Attachment Count": 1,
    "Parts By Slot": 1, "Parts Slots": 1, "Parts Count": 1,
    "Fits Vehicles": 1, "Fits Vehicles Count": 1, "Fits On": 1, "Fits On Count": 1,
    "Fits Guns": 1, "Fits Guns Count": 1, "Magazines": 1,
    "Used By Guns": 1, "Used By Guns Count": 1, "Sell Price": 1,
    "Box Of Classname": 1, "Comes In Boxes": 1
  };

  function convert(src) {
    var items = src.Items || [];
    var cats = [], catIdx = {}, mods = [], modIdx = {}, fields = [], fieldIdx = {}, slots = [], slotIdx = {};
    var byClass = {};
    items.forEach(function (it, i) { byClass[it.Classname] = i; });
    function idx(list, map, key) {
      if (!(key in map)) { map[key] = list.length; list.push(key); }
      return map[key];
    }
    // Reverse of Takes_By_Slot, to find Fits_On entries it doesn't already cover
    var covered = {};
    items.forEach(function (it, i) {
      var t = it.Takes_By_Slot || {};
      Object.keys(t).forEach(function (s) {
        t[s].forEach(function (c) { covered[c + "\u0001" + it.Classname] = 1; });
      });
    });
    var out = items.map(function (it) {
      var o = { c: idx(cats, catIdx, it.Category), k: it.Classname, n: it.Name || it.Classname, m: idx(mods, modIdx, it["From Mod"] || "") };
      var s = {};
      var any = false;
      Object.keys(it).forEach(function (f) {
        if (DROP[f]) return;
        var v = it[f];
        if (v === "" || v === null || v === undefined) return;
        if (typeof v !== "string") v = String(v);
        s[idx(fields, fieldIdx, f)] = v;
        any = true;
      });
      if (any) o.s = s;
      if (it.Description) o.d = it.Description;
      var t = it.Takes_By_Slot || {};
      var tk = Object.keys(t);
      if (tk.length) {
        o.t = {};
        tk.forEach(function (slot) {
          var list = t[slot].map(function (c) { return byClass[c]; }).filter(function (x) { return x !== undefined; });
          if (list.length) o.t[idx(slots, slotIdx, slot)] = list;
        });
      }
      var extra = (it.Fits_On || []).filter(function (c) { return !covered[it.Classname + "\u0001" + c] && byClass[c] !== undefined; })
        .map(function (c) { return byClass[c]; });
      if (extra.length) o.f = extra;
      // An ammo box links to the round inside (mod 1.1 and newer)
      var inside = it["Box Of Classname"];
      if (inside && byClass[inside] !== undefined) o.b = byClass[inside];
      return o;
    });
    return {
      meta: { madeBy: src.Made_By || "", date: src.Date || "", which: src.Which_Items || "", count: out.length },
      cats: cats, mods: mods, fields: fields, slots: slots, items: out
    };
  }

  root.BZConvert = convert;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = convert;
    if (require.main === module) {
      var fs = require("fs");
      var inFile = process.argv[2], outFile = process.argv[3] || "data.json";
      var data = convert(JSON.parse(fs.readFileSync(inFile, "utf8")));
      fs.writeFileSync(outFile, JSON.stringify(data));
      console.log("Wrote " + outFile + ": " + data.items.length + " items, " + Math.round(fs.statSync(outFile).size / 1024) + " KB");
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
