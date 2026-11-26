
(function () {
  "use strict";

  
  var STORAGE_KEY = "contacts";
  var contacts = [];
  var editingId = null;      
  var currentAvatar = "";    
  var modal = null;          

  
  var NAME_REGEX = /^[a-zA-Z؀-ۿ\s]{2,50}$/;
  var PHONE_REGEX = /^(\+20|0020|20)?0?1[0125][0-9]{8}$/;
  var EMAIL_REGEX = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;

  
  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function generateId() {
    return "contact_" + new Date().getTime() + "_" + Math.floor(Math.random() * 1000);
  }

  function getInitials(name) {
    if (!name) { return "?"; }
    var parts = name.replace(/^\s+|\s+$/g, "").split(/\s+/);
    if (parts.length >= 2) {
      return parts[0].charAt(0).toUpperCase() + parts[parts.length - 1].charAt(0).toUpperCase();
    }
    return parts[0].charAt(0).toUpperCase();
  }

  function normalizePhone(phone) {
    return phone.replace(/[\s\-\(\)\+]/g, "");
  }

  
  function saveContacts() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
      return true;
    } catch (err) {
      Swal.fire({ icon: "error", title: "Storage Full", text: "Could not save contacts. Try using a smaller photo." });
      return false;
    }
  }

  function loadContacts() {
    var data = null;
    try {
      data = localStorage.getItem(STORAGE_KEY);
      contacts = data ? JSON.parse(data) : [];
    } catch (err) {
      contacts = [];
    }
  }

  /* ================= CRUD ================= */
  function findContact(id) {
    for (var i = 0; i < contacts.length; i++) {
      if (contacts[i].id === id) { return contacts[i]; }
    }
    return null;
  }

  function addContact(data) {
    var contact = {
      id: generateId(),
      name: data.name,
      phone: data.phone,
      email: data.email,
      address: data.address,
      notes: data.notes,
      group: data.group,
      avatar: data.avatar,
      isFavorite: data.isFavorite,
      isEmergency: data.isEmergency,
      createdAt: new Date().toISOString()
    };
    contacts.push(contact);
    return saveContacts();
  }

  function updateContact(id, data) {
    var contact = findContact(id);
    if (!contact) { return false; }
    contact.name = data.name;
    contact.phone = data.phone;
    contact.email = data.email;
    contact.address = data.address;
    contact.notes = data.notes;
    contact.group = data.group;
    contact.avatar = data.avatar;
    contact.isFavorite = data.isFavorite;
    contact.isEmergency = data.isEmergency;
    return saveContacts();
  }

  function deleteContact(id) {
    var kept = [];
    for (var i = 0; i < contacts.length; i++) {
      if (contacts[i].id !== id) { kept.push(contacts[i]); }
    }
    contacts = kept;
    saveContacts();
  }

  function searchContacts(term) {
    if (!term) { return contacts; }
    var lower = term.toLowerCase();
    var result = [];
    for (var i = 0; i < contacts.length; i++) {
      var c = contacts[i];
      if (c.name.toLowerCase().indexOf(lower) !== -1 ||
          c.phone.indexOf(term) !== -1 ||
          c.email.toLowerCase().indexOf(lower) !== -1) {
        result.push(c);
      }
    }
    return result;
  }

  function filterBy(flag) {
    var result = [];
    for (var i = 0; i < contacts.length; i++) {
      if (contacts[i][flag]) { result.push(contacts[i]); }
    }
    return result;
  }

  
  function avatarHtml(contact, size) {
    var sizeClass = "avatar avatar-" + size;
    if (contact.avatar) {
      return '<img src="' + escapeHtml(contact.avatar) + '" alt="' + escapeHtml(contact.name) + '" class="' + sizeClass + '">';
    }
    var colorIndex = contact.name.length % 8;
    return '<div class="' + sizeClass + ' av-' + colorIndex + '">' + escapeHtml(getInitials(contact.name)) + '</div>';
  }

  function groupTagClass(group) {
    var known = { family: 1, friends: 1, work: 1, school: 1, other: 1 };
    return known[group] ? "tag-" + group : "tag-other";
  }

  function contactCardHtml(c) {
    var id = escapeHtml(c.id);
    var name = escapeHtml(c.name);
    var phone = escapeHtml(c.phone);
    var email = escapeHtml(c.email);
    var html = "";

    html += '<div class="col-12 col-sm-6">';
    html += '<div class="contact-card">';
    html += '<div class="card-top">';

   
    html += '<div class="d-flex align-items-start gap-3">';
    html += '<div class="avatar-wrap">' + avatarHtml(c, "lg");
    if (c.isEmergency) { html += '<div class="badge-dot emg"><i class="fa-solid fa-heart-pulse"></i></div>'; }
    if (c.isFavorite) { html += '<div class="badge-dot fav"><i class="fa-solid fa-star"></i></div>'; }
    html += '</div>';
    html += '<div class="flex-grow-1 min-w-0 pt-1">';
    html += '<h3 class="card-name text-truncate">' + name + '</h3>';
    html += '<div class="d-flex align-items-center gap-2 mt-1">';
    html += '<div class="mini-icon mi-blue"><i class="fa-solid fa-phone"></i></div>';
    html += '<span class="muted-text text-truncate">' + phone + '</span>';
    html += '</div></div></div>';

    
    html += '<div class="mt-3 d-flex flex-column gap-2">';
    if (c.email) {
      html += '<div class="d-flex align-items-center gap-2">';
      html += '<div class="mini-icon md mi-violet"><i class="fa-solid fa-envelope"></i></div>';
      html += '<span class="detail-text text-truncate">' + email + '</span></div>';
    }
    if (c.address) {
      html += '<div class="d-flex align-items-center gap-2">';
      html += '<div class="mini-icon md mi-emerald"><i class="fa-solid fa-location-dot"></i></div>';
      html += '<span class="detail-text text-truncate">' + escapeHtml(c.address) + '</span></div>';
    }
    html += '</div>';

    
    if (c.group || c.isEmergency) {
      html += '<div class="d-flex flex-wrap gap-2 mt-3">';
      if (c.group) { html += '<span class="tag ' + groupTagClass(c.group) + '">' + escapeHtml(c.group) + '</span>'; }
      if (c.isEmergency) { html += '<span class="tag tag-emergency"><i class="fa-solid fa-heart-pulse"></i>Emergency</span>'; }
      html += '</div>';
    }
    html += '</div>'; 

    
    html += '<div class="card-footer-bar">';
    html += '<div class="d-flex align-items-center gap-2">';
    html += '<a href="tel:' + phone + '" class="act-btn act-call" title="Call"><i class="fa-solid fa-phone"></i></a>';
    if (c.email) {
      html += '<a href="mailto:' + email + '" class="act-btn act-mail" title="Email"><i class="fa-solid fa-envelope"></i></a>';
    }
    html += '</div>';
    html += '<div class="d-flex align-items-center gap-2">';
    html += '<button type="button" class="act-btn act-fav' + (c.isFavorite ? ' on' : '') + '" data-action="favorite" data-id="' + id + '" title="Favorite">' +
            (c.isFavorite ? '<i class="fa-solid fa-star"></i>' : '<i class="fa-regular fa-star"></i>') + '</button>';
    html += '<button type="button" class="act-btn act-emg' + (c.isEmergency ? ' on' : '') + '" data-action="emergency" data-id="' + id + '" title="Emergency">' +
            (c.isEmergency ? '<i class="fa-solid fa-heart-pulse"></i>' : '<i class="fa-regular fa-heart"></i>') + '</button>';
    html += '<button type="button" class="act-btn act-edit" data-action="edit" data-id="' + id + '" title="Edit"><i class="fa-solid fa-pen"></i></button>';
    html += '<button type="button" class="act-btn act-del" data-action="delete" data-id="' + id + '" title="Delete"><i class="fa-solid fa-trash"></i></button>';
    html += '</div></div>';

    html += '</div></div>';
    return html;
  }

  function renderContacts(list) {
    var row = $("contactsRow");
    if (!list.length) {
      row.innerHTML =
        '<div class="col-12"><div class="empty-state">' +
        '<div class="empty-icon"><i class="fa-solid fa-address-book"></i></div>' +
        '<p class="t1">No contacts found</p>' +
        '<p class="t2">Click "Add Contact" to get started</p>' +
        '</div></div>';
      return;
    }
    var html = "";
    for (var i = 0; i < list.length; i++) { html += contactCardHtml(list[i]); }
    row.innerHTML = html;
  }

  
  function renderSideList(list, desktopId, mobileId, emptyText, color) {
    var callClass = color === "amber" ? "green" : "red";
    var desktop = "";
    var mobile = "";

    if (!list.length) {
      desktop = '<p class="side-empty">' + emptyText + '</p>';
      mobile = desktop;
    }

    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      var name = escapeHtml(c.name);
      var phone = escapeHtml(c.phone);

      desktop +=
        '<div class="side-item ' + color + '">' +
          '<div class="flex-shrink-0">' + avatarHtml(c, "sm") + '</div>' +
          '<div class="flex-grow-1 min-w-0">' +
            '<h4 class="text-truncate">' + name + '</h4>' +
            '<p class="text-truncate">' + phone + '</p>' +
          '</div>' +
          '<a href="tel:' + phone + '" class="side-call ' + callClass + '" title="Call"><i class="fa-solid fa-phone"></i></a>' +
        '</div>';

      mobile +=
        '<div class="col-12 col-sm-6">' +
          '<a href="tel:' + phone + '" class="mobile-item ' + color + '">' +
            '<div class="flex-shrink-0">' + avatarHtml(c, "xs") + '</div>' +
            '<div class="flex-grow-1 min-w-0">' +
              '<h4 class="text-truncate">' + name + '</h4>' +
              '<p class="text-truncate">' + phone + '</p>' +
            '</div>' +
            '<div class="mobile-call ' + callClass + '"><i class="fa-solid fa-phone"></i></div>' +
          '</a>' +
        '</div>';
    }

    $(desktopId).innerHTML = desktop;
    $(mobileId).innerHTML = mobile;
  }

  function renderStats() {
    var total = contacts.length;
    $("totalCount").innerHTML = total;
    $("favoritesCount").innerHTML = filterBy("isFavorite").length;
    $("emergencyCount").innerHTML = filterBy("isEmergency").length;
    $("contactsSubtitle").innerHTML = "Manage and organize your " + total + " contacts";
  }

  function renderAll() {
    renderContacts(searchContacts($("searchInput").value.replace(/^\s+|\s+$/g, "")));
    renderSideList(filterBy("isFavorite"), "favoritesList", "favoritesListMobile", "No favorites yet", "amber");
    renderSideList(filterBy("isEmergency"), "emergencyList", "emergencyListMobile", "No emergency contacts", "rose");
    renderStats();
  }

  
  function validateField(inputId, errorId, regex) {
    var input = $(inputId);
    var error = $(errorId);
    var value = input.value.replace(/^\s+|\s+$/g, "");
    var ok = value.length === 0 || regex.test(value);
    if (ok) {
      error.classList.add("d-none");
      input.classList.remove("is-bad");
    } else {
      error.classList.remove("d-none");
      input.classList.add("is-bad");
    }
  }

  function clearFieldErrors() {
    var pairs = [["contactName", "contactNameError"], ["contactPhone", "contactPhoneError"], ["contactEmail", "contactEmailError"]];
    for (var i = 0; i < pairs.length; i++) {
      $(pairs[i][0]).classList.remove("is-bad");
      $(pairs[i][1]).classList.add("d-none");
    }
  }

  
  function setAvatarPreview(src, name) {
    var preview = $("avatarPreview");
    if (src) {
      preview.innerHTML = '<img src="' + escapeHtml(src) + '" alt="Avatar">';
    } else if (name) {
      preview.innerHTML = escapeHtml(getInitials(name));
    } else {
      preview.innerHTML = '<i class="fa-solid fa-user"></i>';
    }
  }

  function openAddModal() {
    editingId = null;
    currentAvatar = "";
    $("modalTitle").innerHTML = "Add New Contact";
    $("contactForm").reset();
    $("contactId").value = "";
    clearFieldErrors();
    setAvatarPreview("", "");
    modal.show();
  }

  function openEditModal(id) {
    var c = findContact(id);
    if (!c) { return; }
    editingId = id;
    currentAvatar = c.avatar || "";
    $("modalTitle").innerHTML = "Edit Contact";
    $("contactId").value = c.id;
    $("contactName").value = c.name;
    $("contactPhone").value = c.phone;
    $("contactEmail").value = c.email;
    $("contactAddress").value = c.address;
    $("contactNotes").value = c.notes;
    $("contactGroup").value = c.group;
    $("contactFavorite").checked = c.isFavorite;
    $("contactEmergency").checked = c.isEmergency;
    clearFieldErrors();
    setAvatarPreview(currentAvatar, c.name);
    modal.show();
  }

  function fail(title, text, fieldId) {
    Swal.fire({ icon: "error", title: title, text: text }).then(function () {
      $(fieldId).focus();
    });
  }

  function handleSubmit(e) {
    e.preventDefault();
    var trim = function (s) { return s.replace(/^\s+|\s+$/g, ""); };

    var name = trim($("contactName").value);
    var phone = trim($("contactPhone").value);
    var email = trim($("contactEmail").value);

    if (!name) { return fail("Missing Name", "Please enter a name for the contact!", "contactName"); }
    if (!NAME_REGEX.test(name)) { return fail("Invalid Name", "Name should contain only letters and spaces (2-50 characters)", "contactName"); }
    if (!phone) { return fail("Missing Phone", "Please enter a phone number!", "contactPhone"); }
    if (!PHONE_REGEX.test(phone)) { return fail("Invalid Phone", "Please enter a valid Egyptian phone number (e.g., 01012345678 or +201012345678)", "contactPhone"); }

    
    for (var i = 0; i < contacts.length; i++) {
      if (contacts[i].id !== editingId && normalizePhone(contacts[i].phone) === normalizePhone(phone)) {
        return fail("Duplicate Phone Number", "A contact with this phone number already exists: " + contacts[i].name, "contactPhone");
      }
    }

    if (email && !EMAIL_REGEX.test(email)) { return fail("Invalid Email", "Please enter a valid email address", "contactEmail"); }

    var data = {
      name: name,
      phone: phone,
      email: email,
      address: trim($("contactAddress").value),
      notes: trim($("contactNotes").value),
      group: $("contactGroup").value,
      avatar: currentAvatar,
      isFavorite: $("contactFavorite").checked,
      isEmergency: $("contactEmergency").checked
    };

    var ok = editingId ? updateContact(editingId, data) : addContact(data);
    if (!ok) { loadContacts(); return; }

    Swal.fire({
      icon: "success",
      title: editingId ? "Updated!" : "Added!",
      text: editingId ? "Contact has been updated successfully." : "Contact has been added successfully.",
      timer: 1500,
      showConfirmButton: false
    });
    modal.hide();
    renderAll();
  }

  
  function handleAvatarChange(e) {
    var file = e.target.files && e.target.files[0];
    if (!file) { return; }
    if (!/^image\//.test(file.type)) {
      Swal.fire({ icon: "error", title: "Invalid File", text: "Please choose an image file." });
      return;
    }
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        var max = 200;
        var scale = Math.min(1, max / Math.max(img.width, img.height));
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        currentAvatar = canvas.toDataURL("image/jpeg", 0.85);
        setAvatarPreview(currentAvatar, "");
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  
  function toggleFlag(id, flag) {
    var c = findContact(id);
    if (!c) { return; }
    c[flag] = !c[flag];
    saveContacts();
    renderAll();
  }

  function confirmDelete(id) {
    var c = findContact(id);
    if (!c) { return; }
    Swal.fire({
      title: "Delete Contact?",
      text: "Are you sure you want to delete " + c.name + "? This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel"
    }).then(function (result) {
      if (result.isConfirmed) {
        deleteContact(id);
        renderAll();
        Swal.fire({ icon: "success", title: "Deleted!", text: "Contact has been deleted.", timer: 1500, showConfirmButton: false });
      }
    });
  }

 
  function handleGridClick(e) {
    var target = e.target;
    while (target && target !== this && !target.getAttribute("data-action")) {
      target = target.parentNode;
    }
    if (!target || target === this) { return; }

    var id = target.getAttribute("data-id");
    switch (target.getAttribute("data-action")) {
      case "favorite": toggleFlag(id, "isFavorite"); break;
      case "emergency": toggleFlag(id, "isEmergency"); break;
      case "edit": openEditModal(id); break;
      case "delete": confirmDelete(id); break;
    }
  }

  
  function init() {
    modal = new bootstrap.Modal($("contactModal"));
    loadContacts();
    renderAll();

    $("addContactBtn").addEventListener("click", openAddModal);
    $("contactForm").addEventListener("submit", handleSubmit);
    $("avatarInput").addEventListener("change", handleAvatarChange);
    $("contactsRow").addEventListener("click", handleGridClick);
    $("searchInput").addEventListener("input", function () { renderAll(); });

    $("contactName").addEventListener("input", function () { validateField("contactName", "contactNameError", NAME_REGEX); });
    $("contactPhone").addEventListener("input", function () { validateField("contactPhone", "contactPhoneError", PHONE_REGEX); });
    $("contactEmail").addEventListener("input", function () { validateField("contactEmail", "contactEmailError", EMAIL_REGEX); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
