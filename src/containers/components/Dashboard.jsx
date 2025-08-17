import React, { useState, useEffect } from 'react';

function Dashboard() {
    // State variables
    const [files, setFiles] = useState([]);
    const [categories, setCategories] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [selectedReports, setSelectedReports] = useState([]);
    const [selectedTab, setSelectedTab] = useState('files');
    const [searchQuery, setSearchQuery] = useState('');
    const [filterCategory, setFilterCategory] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [filterFrom, setFilterFrom] = useState('');
    const [filterTo, setFilterTo] = useState('');
    const [showFileModal, setShowFileModal] = useState(false);
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [currentFile, setCurrentFile] = useState(null);
    const [viewFileData, setViewFileData] = useState(null);
    const [photoPreview, setPhotoPreview] = useState('');
    const [theme, setTheme] = useState('light');
    const [showNotificationDropdown, setShowNotificationDropdown] = useState(false);
    const [showLogoutModal, setShowLogoutModal] = useState(false);

    // Backend API URL
    const API_URL = import.meta.env.VITE_REACT_APP;

    // Load data from backend on mount
    useEffect(() => {
        const loadFromAPI = async () => {
            try {
                const [filesRes, categoriesRes, notificationsRes] = await Promise.all([
                    fetch(`${API_URL}/api/files`),
                    fetch(`${API_URL}/api/categories`),
                    fetch(`${API_URL}/api/notifications`)
                ]);
                const filesData = await filesRes.json();
                const categoriesData = await categoriesRes.json();
                const notificationsData = await notificationsRes.json();

                // Ensure all files have _id and photoData
                const normalizedFiles = filesData.map(f => ({
                    ...f,
                    _id: f._id,
                    photoData: f.photoData || null,
                    photoPublicId: f.photoPublicId || null
                }));

                setFiles(normalizedFiles);
                setCategories(categoriesData);
                setNotifications(notificationsData);

                const savedTheme = localStorage.getItem("theme") || "light";
                setTheme(savedTheme);
                document.body.setAttribute("data-theme", savedTheme);

                // Check for overdue files after loading data
                checkOverdueFiles(normalizedFiles);
            } catch (error) {
                console.error("Error loading data from API:", error);
            }
        };

        loadFromAPI();
    }, []);

    // Re-check for overdue files whenever files or notifications change
    useEffect(() => {
        checkOverdueFiles();
    }, [files, notifications]);

    // Click outside notification dropdown
    useEffect(() => {
        const handleClickOutside = (event) => {
            const notificationContainer = document.querySelector('.notification-container');
            if (notificationContainer && !notificationContainer.contains(event.target)) {
                setShowNotificationDropdown(false);
            }
        };

        document.addEventListener('click', handleClickOutside);
        return () => {
            document.removeEventListener('click', handleClickOutside);
        };
    }, []);

    const getFileStatus = (file) => {
        if (!file.forDelivery) return "not-for-delivery";
        if (file.delivered) return "delivered";
        if (file.forDelivery && file.dueDate) {
            const now = new Date();
            const due = new Date(file.dueDate);
            if (now > due) return "overdue";
        }
        return "pending";
    };

    // Update stats
    const updateStats = () => ({
        totalFiles: files.length,
        pendingFiles: files.filter(f => getFileStatus(f) === "pending").length,
        overdueFiles: files.filter(f => getFileStatus(f) === "overdue").length,
        deliveredFiles: files.filter(f => getFileStatus(f) === "delivered").length
    });

    // Toggle theme
    const toggleTheme = () => {
        const newTheme = theme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
        document.body.setAttribute("data-theme", newTheme);
        localStorage.setItem("theme", newTheme);
    };

    // Switch tabs
    const switchTab = (tabId) => {
        setSelectedTab(tabId);
        if (tabId === 'reports') renderReportsTable();
    };

    // Render category list
    const renderCategoryList = () => {
        if (categories.length === 0) {
            return <li className="empty-state">No categories yet</li>;
        }

        return categories.map((category) => (
            <li key={category._id}>
                {category.name}
                <div className="category-actions">
                    <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleEditCategory(categories.findIndex(c => c._id === category._id))}
                    >
                        Edit
                    </button>
                    <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteCategory(categories.findIndex(c => c._id === category._id))}
                    >
                        Delete
                    </button>
                </div>
            </li>
        ));
    };

    // Category modal
    const openCategoryModal = () => setShowCategoryModal(true);
    const closeCategoryModal = () => setShowCategoryModal(false);

    // Save category
    const saveCategory = async (e) => {
        e.preventDefault();
        const categoryName = document.getElementById("catName").value.trim();
        const categoryId = document.getElementById("catId").value;

        if (!categoryName) {
            alert("Category name cannot be empty");
            return;
        }

        try {
            const body = { name: categoryName };
            let response;

            if (categoryId) {
                response = await fetch(`${API_URL}/api/categories/${categoryId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body)
                });
            } else {
                response = await fetch(`${API_URL}/api/categories`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body)
                });
            }

            const result = await response.json();

            if (response.ok) {
                if (categoryId) {
                    const updatedCategories = categories.map(c => c._id === categoryId ? result : c);
                    setCategories(updatedCategories);

                    const oldName = categories.find(c => c._id === categoryId)?.name;
                    const updatedFiles = files.map(f => f.category === oldName ? { ...f, category: categoryName } : f);
                    setFiles(updatedFiles);

                    alert("Category updated successfully");
                } else {
                    setCategories([...categories, result]);
                    alert("Category added successfully");
                }

                closeCategoryModal();
            } else {
                alert(result.message || "Error saving category");
            }
        } catch (error) {
            console.error('Save category error:', error);
            alert("Connection error. Please try again.");
        }
    };

    // Edit/delete category
    const handleEditCategory = (index) => {
        const category = categories[index];
        document.getElementById("catId").value = category._id;
        document.getElementById("catName").value = category.name;
        openCategoryModal();
    };

    const handleDeleteCategory = async (index) => {
        const categoryName = categories[index].name;
        const isUsed = files.some(f => f.category === categoryName);

        if (isUsed) {
            alert(`Cannot delete category "${categoryName}" because it's in use.`);
            return;
        }

        if (window.confirm(`Delete category "${categoryName}"?`)) {
            try {
                const response = await fetch(`${API_URL}/api/categories/${categories[index]._id}`, {
                    method: 'DELETE'
                });

                if (response.ok) {
                    const updatedCategories = categories.filter((_, i) => i !== index);
                    setCategories(updatedCategories);
                } else {
                    const result = await response.json();
                    alert(result.message || "Error deleting category");
                }
            } catch (error) {
                console.error('Delete category error:', error);
                alert("Connection error.");
            }
        }
    };

    // File modal
    const openFileModal = () => {
        setCurrentFile({
            _id: null,
            title: '',
            description: '',
            createdAt: new Date(),
            location: '',
            forDelivery: false,
            deliveryLocation: '',
            dueDate: null,
            category: '',
            delivered: false,
            photoData: ''
        });
        setPhotoPreview('');
        setShowFileModal(true);
    };

    const openEditFileModal = (id) => {
        const file = files.find(f => f._id === id);
        if (!file) return;

        setCurrentFile({ ...file });
        setPhotoPreview(file.photoData || '');
        setShowFileModal(true);
    };

    const closeFileModal = () => setShowFileModal(false);

    const handleFileInputChange = (e) => {
        const { id, value, type, checked } = e.target;
        setCurrentFile({
            ...currentFile,
            [id]: type === 'checkbox' ? checked : value
        });
    };

    const previewPhoto = (event) => {
        const file = event.target.files[0];
        if (!file) return;

        // Validate file type
        if (!file.type.match(/^image\/(jpeg|jpg|png|gif|webp)$/)) {
            alert("Only JPEG, PNG, GIF, and WebP images are allowed.");
            event.target.value = "";
            return;
        }

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            alert("Image is too large. Maximum size is 5MB.");
            event.target.value = "";
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            setPhotoPreview(e.target.result);
            setCurrentFile({ ...currentFile, photoData: e.target.result });
        };
        reader.readAsDataURL(file);
    };

    const removePhoto = () => {
        setPhotoPreview('');
        setCurrentFile({ ...currentFile, photoData: '' });
        document.getElementById('filePhoto').value = '';
    };

    const saveFile = async (e) => {
        e.preventDefault();
        const { _id, title, description, location, forDelivery, deliveryLocation, dueDate, category } = currentFile;

        if (!title?.trim()) return alert("Title is required");
        if (forDelivery && !deliveryLocation?.trim()) return alert("Delivery location is required");
        if (forDelivery && !dueDate) return alert("Due date is required");

        const fileData = {
            title: title.trim(),
            description: description?.trim() || '',
            location: location.trim(),
            forDelivery,
            deliveryLocation: forDelivery ? deliveryLocation.trim() : '',
            dueDate: forDelivery ? new Date(dueDate).toISOString() : null,
            category: category || "Other"
        };

        try {
            let response;
            let result;

            if (_id) {
                response = await fetch(`${API_URL}/api/files/${_id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(fileData)
                });
                result = await response.json();

                if (response.ok) {
                    const updatedFiles = files.map(f => f._id === _id ? result : f);
                    setFiles(updatedFiles);
                    alert("File updated");
                }
            } else {
                response = await fetch(`${API_URL}/api/files`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(fileData)
                });
                result = await response.json();

                if (response.ok) {
                    setFiles([result, ...files]);
                    alert("File added");
                }
            }

            if (response.ok) {
                closeFileModal();
                if (currentFile.photoData) {
                    await uploadFilePhoto(result._id, currentFile.photoData);
                }
            } else {
                alert(result.message || "Error saving file");
            }
        } catch (error) {
            console.error('Save file error:', error);
            alert("Connection error. Please try again.");
        }
    };

    const uploadFilePhoto = async (fileId, photoData) => {
        if (!fileId) {
            console.error('No fileId provided');
            return;
        }
        if (!photoData) {
            console.error('No photoData to upload');
            return;
        }

        try {
            const response = await fetch(`${API_URL}/api/files/${fileId}/photo`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ photo: photoData })
            });

            const result = await response.json();

            if (response.ok) {
                const updatedFiles = files.map(f => f._id === fileId ? result : f);
                setFiles(updatedFiles);

                if (currentFile?._id === fileId) {
                    setCurrentFile(result);
                }
            } else {
                alert(`Photo upload failed: ${result.message}`);
            }
        } catch (error) {
            console.error('Photo upload error:', error);
            alert("Photo upload failed.");
        }
    };

    const deleteFile = async (id) => {
        if (!window.confirm("Delete this file?")) return;

        try {
            const response = await fetch(`${API_URL}/api/files/${id}`, { method: 'DELETE' });

            if (response.ok) {
                const updatedFiles = files.filter(f => f._id !== id);
                setFiles(updatedFiles);

                // Remove notifications for this file
                const updatedNotifications = notifications.filter(n => n.fileId !== id);
                setNotifications(updatedNotifications);

                alert("File deleted");
            } else {
                const result = await response.json();
                alert(result.message || "Error");
            }
        } catch (error) {
            console.error('Delete file error:', error);
            alert("Connection error.");
        }
    };

    const markDelivered = async (id) => {
        try {
            const response = await fetch(`${API_URL}/api/files/${id}/deliver`, {
                method: 'POST'
            });

            const result = await response.json();

            if (response.ok) {
                const updatedFiles = files.map(f => f._id === id ? result : f);
                setFiles(updatedFiles);

                // Mark overdue notifications as read for this file
                const updatedNotifications = notifications.map(n => {
                    if (n.fileId === id && n.type === 'overdue' && !n.read) {
                        return { ...n, read: true };
                    }
                    return n;
                });

                setNotifications(updatedNotifications);

                const deliveredFile = files.find(f => f._id === id);
                alert(`"${deliveredFile?.title}" marked as delivered`);

                // Re-check for overdue files after update
                checkOverdueFiles(updatedFiles);
            } else {
                const result = await response.json();
                alert(result.message || "Error");
            }
        } catch (error) {
            console.error('Mark delivered error:', error);
            alert("Connection error.");
        }
    };

    const viewFile = (id) => {
        const file = files.find(f => f._id === id);
        if (!file) return;

        const status = getFileStatus(file);
        const statusText = status === 'not-for-delivery' ? 'No Delivery' : status.charAt(0).toUpperCase() + status.slice(1);

        setViewFileData({ ...file, statusText });
        setShowViewModal(true);
    };

    const closeViewModal = () => setShowViewModal(false);

    // Render tables
    const renderFilesTable = () => {
        let filtered = [...files];

        if (searchQuery) filtered = filtered.filter(f => f.title.toLowerCase().includes(searchQuery.toLowerCase()));
        if (filterCategory) filtered = filtered.filter(f => f.category === filterCategory);
        if (filterFrom) filtered = filtered.filter(f => new Date(f.createdAt) >= new Date(filterFrom));

        if (filterTo) {
            const toDate = new Date(filterTo);
            toDate.setHours(23, 59, 59, 999);
            filtered = filtered.filter(f => new Date(f.createdAt) <= toDate);
        }

        if (filterStatus) filtered = filtered.filter(f => getFileStatus(f) === filterStatus);

        filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        if (filtered.length === 0) {
            return (
                <tr>
                    <td colSpan="10" className="empty-state">
                        <i className="fa-solid fa-folder-open"></i>
                        <h3>No files found</h3>
                        <p>Try adjusting search or create a new file</p>
                    </td>
                </tr>
            );
        }

        return filtered.map(f => {
            const status = getFileStatus(f);
            const statusText = status === 'not-for-delivery' ? 'No Delivery' : status.charAt(0).toUpperCase() + status.slice(1);

            return (
                <tr key={f._id} data-file-id={f._id}>
                    <td className="photo-cell">
                        <div className="photo-container">
                            {f.photoData ? (
                                <img
                                    src={f.photoData}
                                    alt="File"
                                    className="photo-thumbnail"
                                    onError={(e) => {
                                        e.target.style.display = 'none';
                                        e.target.nextSibling.style.display = 'block';
                                    }}
                                />
                            ) : (
                                <div className="no-photo-placeholder">
                                    <i className="fa-solid fa-image"></i>
                                </div>
                            )}
                        </div>
                    </td>
                    <td>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                            <div>
                                <strong>{f.title}</strong>
                                {f.description && <div className="description-preview">{f.description}</div>}
                            </div>
                        </div>
                    </td>
                    <td>{f.category || '-'}</td>
                    <td>{new Date(f.createdAt).toLocaleDateString()}</td>
                    <td>{f.location}</td>
                    <td>{f.forDelivery ? "Yes" : "No"}</td>
                    <td>
                        {f.forDelivery ? (
                            <div className="delivery-location">
                                <i className="fa-solid fa-location-dot"></i>
                                <span>{f.deliveryLocation || '-'}</span>
                            </div>
                        ) : '-'}
                    </td>
                    <td>{f.dueDate ? new Date(f.dueDate).toLocaleDateString() : "-"}</td>
                    <td><span className={`status ${status}`}>{statusText}</span></td>
                    <td className="action-buttons">
                        <button className="btn btn-info" onClick={() => viewFile(f._id)} title="View"><i className="fa-solid fa-eye"></i></button>
                        <button className="btn btn-secondary" onClick={() => openEditFileModal(f._id)} title="Edit"><i className="fa-solid fa-edit"></i></button>
                        <button className="btn btn-danger" onClick={() => deleteFile(f._id)} title="Delete"><i className="fa-solid fa-trash"></i></button>
                        {f.forDelivery && !f.delivered && (
                            <button className="btn btn-success" onClick={() => markDelivered(f._id)} title="Mark Delivered"><i className="fa-solid fa-check"></i></button>
                        )}
                    </td>
                </tr>
            );
        });
    };

    const renderReportsTable = () => {
        const delivered = files.filter(f => f.delivered);

        if (delivered.length === 0) {
            return (
                <tr>
                    <td colSpan="10" className="empty-state">
                        <i className="fa-solid fa-check-circle"></i>
                        <h3>No delivered files</h3>
                        <p>Delivered files will appear here</p>
                    </td>
                </tr>
            );
        }

        return delivered.map(f => {
            const status = getFileStatus(f);
            const statusText = status.charAt(0).toUpperCase() + status.slice(1);

            return (
                <tr key={f._id} className="report-row">
                    <td>
                        <input
                            type="checkbox"
                            className="report-checkbox"
                            data-id={f._id}
                            onChange={(e) => toggleReportSelection(f._id, e.target.checked)}
                            checked={selectedReports.includes(f._id)}
                        />
                    </td>
                    <td className="photo-cell">
                        <div className="photo-container">
                            {f.photoData ? (
                                <img
                                    src={f.photoData}
                                    alt="File"
                                    className="photo-thumbnail"
                                    onError={(e) => {
                                        e.target.style.display = 'none';
                                        e.target.nextSibling.style.display = 'block';
                                    }}
                                />
                            ) : (
                                <div className="no-photo-placeholder">
                                    <i className="fa-solid fa-image"></i>
                                </div>
                            )}
                        </div>
                    </td>
                    <td><strong>{f.title}</strong>{f.description && <div className="description-preview">{f.description}</div>}</td>
                    <td>{f.category || '-'}</td>
                    <td>{new Date(f.createdAt).toLocaleDateString()}</td>
                    <td>{f.location}</td>
                    <td>
                        <div className="delivery-location">
                            <i className="fa-solid fa-location-dot"></i>
                            <span>{f.deliveryLocation || '-'}</span>
                        </div>
                    </td>
                    <td>{f.dueDate ? new Date(f.dueDate).toLocaleDateString() : "-"}</td>
                    <td><span className={`status ${status}`}>{statusText}</span></td>
                    <td className="action-buttons">
                        <button className="btn btn-danger" onClick={() => deleteFile(f._id)} title="Delete"><i className="fa-solid fa-trash"></i></button>
                    </td>
                </tr>
            );
        });
    };

    const toggleReportSelection = (id, selected) => {
        setSelectedReports(selected ? [...selectedReports, id] : selectedReports.filter(r => r !== id));
    };

    const toggleSelectAllReports = (selectAll) => {
        const ids = files.filter(f => f.delivered).map(f => f._id);
        setSelectedReports(selectAll ? ids : []);
    };

    const deleteSelectedReports = () => {
        if (selectedReports.length === 0) return alert("Select files to delete");

        if (window.confirm(`Delete ${selectedReports.length} files?`)) {
            const updated = files.filter(f => !selectedReports.includes(f._id));
            setFiles(updated);
            setSelectedReports([]);
            alert("Files deleted");
        }
    };

    const exportReportsToCSV = () => {
        const delivered = files.filter(f => f.delivered);

        if (delivered.length === 0) {
            // Custom alert for no files to export
            createCustomAlert("No files to export", "info");
            return;
        }

        let csv = "Title,Category,Created,Location,Delivery Location,Due Date,Delivered At\n";

        delivered.forEach(f => {
            csv += `"${f.title}","${f.category || ''}","${new Date(f.createdAt).toLocaleDateString()}","${f.location}","${f.deliveryLocation || ''}","${f.dueDate ? new Date(f.dueDate).toLocaleDateString() : ''}","${f.deliveredAt ? new Date(f.deliveredAt).toLocaleDateString() : ''}"\n`;
        });

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'delivered_files_report.csv';
        a.click();

        // Custom alert for successful export
        createCustomAlert("Exported to CSV", "success");
    };

    // Add this function to create custom alerts
    const createCustomAlert = (message, type) => {
        // Remove any existing alerts
        const existingAlert = document.querySelector('.custom-alert');
        if (existingAlert) {
            existingAlert.remove();
        }

        // Create alert element
        const alert = document.createElement('div');
        alert.className = `custom-alert fixed top-4 right-4 max-w-md z-50 p-4 rounded-lg shadow-lg transition-all duration-300 transform translate-x-0 opacity-100 ${type === 'success' ? 'bg-green-100 border-l-4 border-green-500 text-green-700' :
            type === 'info' ? 'bg-blue-100 border-l-4 border-blue-500 text-blue-700' :
                'bg-red-100 border-l-4 border-red-500 text-red-700'
            }`;

        // Set alert content
        alert.innerHTML = `
        <div class="flex items-start">
            <div class="flex-shrink-0">
                ${type === 'success' ?
                '<svg class="w-5 h-5 text-green-500 mt-0.5" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path></svg>' :
                type === 'info' ?
                    '<svg class="w-5 h-5 text-blue-500 mt-0.5" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2h-1V9a1 1 0 00-1-1z" clip-rule="evenodd"></path></svg>' :
                    '<svg class="w-5 h-5 text-red-500 mt-0.5" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"></path></svg>'
            }
            </div>
            <div class="ml-3">
                <p class="text-sm font-medium">${message}</p>
            </div>
            <button class="ml-auto pl-2" onclick="this.parentElement.parentElement.remove()">
                <svg class="w-4 h-4 opacity-70 hover:opacity-100" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"></path></svg>
            </button>
        </div>
    `;

        // Add to DOM
        document.body.appendChild(alert);

        // Auto-remove after 3 seconds
        setTimeout(() => {
            alert.style.transform = 'translateX(100%)';
            alert.style.opacity = '0';
            setTimeout(() => {
                if (alert.parentElement) {
                    alert.remove();
                }
            }, 300);
        }, 3000);
    };
    // Notifications
    const checkOverdueFiles = (filesToCheck = files) => {
        const now = new Date();
        const newNotifications = [...notifications];

        // Create overdue notifications
        filesToCheck.forEach(file => {
            if (file.forDelivery && !file.delivered && file.dueDate) {
                const due = new Date(file.dueDate);
                if (due < now) {
                    // Check if notification already exists and is unread
                    const exists = newNotifications.some(n =>
                        n.fileId === file._id && !n.read && n.type === 'overdue'
                    );

                    if (!exists) {
                        newNotifications.push({
                            _id: Date.now() + Math.random(),
                            fileId: file._id,
                            message: `${file.title} is overdue! Please deliver immediately.`,
                            type: 'overdue',
                            date: new Date(),
                            read: false
                        });
                    }
                }
            }
        });

        // Clean up: remove notifications for delivered/deleted files
        const filteredNotifications = newNotifications.filter(n => {
            const file = files.find(f => f._id === n.fileId);
            if (!file) return false;
            if (file.delivered && n.type === 'overdue') return false;
            return true;
        });

        setNotifications(filteredNotifications);
    };

    const updateNotificationCount = () => notifications.filter(n => !n.read).length;

    const renderNotificationList = () => {
        const unread = notifications.filter(n => !n.read).sort((a, b) => new Date(b.date) - new Date(a.date));

        if (unread.length === 0) {
            return (
                <div className="empty-notifications">
                    <i className="fa-solid fa-check-circle"></i>
                    <p>No new notifications</p>
                </div>
            );
        }

        return unread.map(n => {
            const file = files.find(f => f._id === n.fileId);
            if (!file) return null;

            return (
                <div key={n._id} className="notification-item" onClick={() => { highlightFile(n.fileId); setShowNotificationDropdown(false); }}>
                    <div className="notification-title"><i className="fa-solid fa-exclamation-circle"></i> {n.message}</div>
                    <div className="notification-date">{new Date(n.date).toLocaleString()}</div>
                    <div className="notification-actions">
                        <button className="btn btn-success" onClick={(e) => { e.stopPropagation(); markDelivered(file._id); }}>Mark as Delivered</button>
                    </div>
                </div>
            );
        });
    };

    const highlightFile = (id) => {
        const row = document.querySelector(`tr[data-file-id="${id}"]`);
        if (row) {
            row.classList.add("highlight");
            row.scrollIntoView({ behavior: "smooth", block: "center" });
            setTimeout(() => row.classList.remove("highlight"), 3000);
        }
    };

    const clearNotifications = async () => {
        await fetch(`${API_URL}/api/notifications/read`, { method: 'PUT' });
        setNotifications(notifications.map(n => ({ ...n, read: true })));
        setShowNotificationDropdown(false);
    };

    // Logout
    const confirmLogout = () => setShowLogoutModal(true);
    const cancelLogout = () => setShowLogoutModal(false);
    const performLogout = () => {
        localStorage.removeItem('user');
        localStorage.removeItem('isLoggedIn');
        window.location.href = "/login", { require: true };
    };

    const stats = updateStats();

    return (
        <div id="appContent">
            <nav>
                <h1><i className="fa-solid fa-folder-open"></i> File Manager</h1>
                <div className="nav-actions">
                    <div className="notification-container">
                        <div className="notification-bell" onClick={() => setShowNotificationDropdown(!showNotificationDropdown)}>
                            <i className="fa-solid fa-bell"></i>
                            <span className="notification-count">{updateNotificationCount()}</span>
                        </div>
                        <div className={`notification-dropdown ${showNotificationDropdown ? 'open' : ''}`}>
                            <div className="notification-header">
                                <h3>Notifications</h3>
                                <button className="clear-notifications" onClick={clearNotifications}>Clear All</button>
                            </div>
                            <div>{renderNotificationList()}</div>
                        </div>
                    </div>

                    {/* Theme Toggle */}
                    <div className="theme-switch">
                        <input
                            type="checkbox"
                            id="themeToggle"
                            checked={theme === 'dark'}
                            onChange={toggleTheme}
                        />
                        <label htmlFor="themeToggle"></label>
                    </div>

                    {/* Logout Button */}
                    <button className="btn btn-logout" onClick={confirmLogout}>
                        <i className="fa-solid fa-sign-out-alt"></i> Logout
                    </button>
                </div>
            </nav>

            {/* Logout Modal */}
            {showLogoutModal && (
                <div className="modal open">
                    <div className="modal-content" style={{ maxWidth: '400px', padding: '2rem' }}>
                        <h2>Confirm Logout</h2>
                        <p>Are you sure you want to log out of the File Manager?</p>
                        <div style={{ marginTop: 'var(--spacing-md)', textAlign: 'right' }}>
                            <button className="btn btn-secondary" onClick={cancelLogout}>Cancel</button>
                            <button
                                className="btn btn-danger"
                                onClick={performLogout}
                                style={{ marginLeft: 'var(--spacing-sm)' }}
                            >
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="container">
                {/* Stats */}
                <div className="dashboard-stats">
                    <div className="stat-card">
                        <i className="fa-solid fa-file stat-icon"></i>
                        <div className="stat-value" id="totalFiles">{stats.totalFiles}</div>
                        <div className="stat-label">Total Files</div>
                    </div>
                    <div className="stat-card">
                        <i className="fa-solid fa-truck-fast stat-icon"></i>
                        <div className="stat-value" id="pendingFiles">{stats.pendingFiles}</div>
                        <div className="stat-label">Pending Delivery</div>
                    </div>
                    <div className="stat-card">
                        <i className="fa-solid fa-clock stat-icon"></i>
                        <div className="stat-value" id="overdueFiles">{stats.overdueFiles}</div>
                        <div className="stat-label">Overdue Files</div>
                    </div>
                    <div className="stat-card">
                        <i className="fa-solid fa-check-circle stat-icon"></i>
                        <div className="stat-value" id="deliveredFiles">{stats.deliveredFiles}</div>
                        <div className="stat-label">Delivered</div>
                    </div>
                </div>

                {/* Tabs */}
                <div className="tabs">
                    <div
                        className={`tab ${selectedTab === 'files' ? 'active' : ''}`}
                        onClick={() => switchTab('files')}
                    >
                        Files
                    </div>
                    <div
                        className={`tab ${selectedTab === 'reports' ? 'active' : ''}`}
                        onClick={() => switchTab('reports')}
                    >
                        Delivery Reports
                    </div>
                </div>

                {/* Files Tab */}
                <div id="filesTab" className={`tab-content ${selectedTab === 'files' ? 'active' : ''}`}>
                    <div className="toolbar">
                        <button className="btn" onClick={openFileModal}>
                            <i className="fa-solid fa-plus"></i> Add File
                        </button>
                        <button className="btn btn-secondary" onClick={openCategoryModal}>
                            <i className="fa-solid fa-tags"></i> Manage Categories
                        </button>
                        <input
                            type="text"
                            id="searchInput"
                            placeholder="Search files…"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        <select
                            id="filterCategory"
                            value={filterCategory}
                            onChange={(e) => setFilterCategory(e.target.value)}
                        >
                            <option value="">All Categories</option>
                            {categories.map((category) => (
                                <option key={category._id} value={category.name}>
                                    {category.name}
                                </option>
                            ))}
                        </select>
                        <select
                            id="filterStatus"
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                        >
                            <option value="">All Status</option>
                            <option value="pending">Pending</option>
                            <option value="delivered">Delivered</option>
                            <option value="overdue">Overdue</option>
                        </select>
                        <div className="toolbar-group">
                            <input
                                type="date"
                                id="filterFrom"
                                value={filterFrom}
                                onChange={(e) => setFilterFrom(e.target.value)}
                                className="mb-sm"
                            />
                            <input
                                type="date"
                                id="filterTo"
                                value={filterTo}
                                onChange={(e) => setFilterTo(e.target.value)}
                            />
                        </div>
                        <button
                            className="btn btn-icon"
                            title="Refresh"
                            onClick={() => window.location.reload()}
                        >
                            <i className="fa-solid fa-sync-alt"></i>
                        </button>
                    </div>
                    <div className="table-card">
                        <table>
                            <thead>
                                <tr>
                                    <th style={{ width: '8%' }}>Photo</th>
                                    <th style={{ width: '17%' }}>Title</th>
                                    <th style={{ width: '10%' }}>Category</th>
                                    <th style={{ width: '8%' }}>Created</th>
                                    <th style={{ width: '10%' }}>Location</th>
                                    <th style={{ width: '6%' }}>Delivery</th>
                                    <th style={{ width: '12%' }}>Delivery Location</th>
                                    <th style={{ width: '8%' }}>Due Date</th>
                                    <th style={{ width: '8%' }}>Status</th>
                                    <th style={{ width: '13%' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody id="fileTableBody">
                                {renderFilesTable()}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Reports Tab */}
                <div id="reportsTab" className={`tab-content ${selectedTab === 'reports' ? 'active' : ''}`}>
                    <div className="reports-controls">
                        <div className="bulk-actions">
                            <button
                                className="btn btn-danger"
                                onClick={deleteSelectedReports}
                            >
                                <i className="fa-solid fa-trash"></i> Delete Selected
                            </button>
                            <button
                                className="btn btn-secondary"
                                onClick={exportReportsToCSV}
                            >
                                <i className="fa-solid fa-file-csv"></i> Export to CSV
                            </button>
                        </div>
                        <div className="select-all-container">
                            <input
                                type="checkbox"
                                id="selectAllReports"
                                onChange={(e) => toggleSelectAllReports(e.target.checked)}
                                checked={selectedReports.length > 0 && selectedReports.length === files.filter(f => f.delivered).length}
                            />
                            <label htmlFor="selectAllReports">Select All</label>
                        </div>
                    </div>
                    <div className="table-card">
                        <table>
                            <thead>
                                <tr>
                                    <th></th>
                                    <th>Photo</th>
                                    <th>Title</th>
                                    <th>Category</th>
                                    <th>Created</th>
                                    <th>Location</th>
                                    <th>Delivery Location</th>
                                    <th>Due Date</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody id="reportsTableBody">
                                {renderReportsTable()}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* File Modal */}
            {showFileModal && (
                <div id="fileModal" className="modal open">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h2 id="fileModalTitle">
                                {currentFile?._id ? 'Edit File' : 'New File'}
                            </h2>
                            <span className="close" onClick={closeFileModal}>&times;</span>
                        </div>
                        <form id="fileForm" onSubmit={saveFile}>
                            <input type="hidden" id="_id" value={currentFile?._id || ''} />
                            <div className="form-group">
                                <label htmlFor="title">Title</label>
                                <input
                                    type="text"
                                    id="title"
                                    value={currentFile?.title || ''}
                                    onChange={handleFileInputChange}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="description">Description</label>
                                <textarea
                                    id="description"
                                    rows="3"
                                    value={currentFile?.description || ''}
                                    onChange={handleFileInputChange}
                                ></textarea>
                            </div>
                            <div className="form-group">
                                <label htmlFor="createdAt">Created At</label>
                                <input
                                    type="text"
                                    id="createdAt"
                                    value={currentFile?.createdAt ? new Date(currentFile.createdAt).toLocaleString() : ''}
                                    readOnly
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="location">Location</label>
                                <input
                                    type="text"
                                    id="location"
                                    value={currentFile?.location || ''}
                                    onChange={handleFileInputChange}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="forDelivery">For Delivery?</label>
                                <select
                                    id="forDelivery"
                                    value={currentFile?.forDelivery ? 'yes' : 'no'}
                                    onChange={handleFileInputChange}
                                >
                                    <option value="no">No</option>
                                    <option value="yes">Yes</option>
                                </select>
                            </div>
                            {currentFile?.forDelivery && (
                                <div id="deliveryFields">
                                    <div className="form-group">
                                        <label htmlFor="deliveryLocation">Delivery Location</label>
                                        <input
                                            type="text"
                                            id="deliveryLocation"
                                            placeholder="Enter delivery address"
                                            value={currentFile?.deliveryLocation || ''}
                                            onChange={handleFileInputChange}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label htmlFor="dueDate">Due Date</label>
                                        <input
                                            type="date"
                                            id="dueDate"
                                            value={currentFile?.dueDate ? new Date(currentFile.dueDate).toISOString().slice(0, 10) : ''}
                                            onChange={handleFileInputChange}
                                        />
                                    </div>
                                </div>
                            )}
                            <div className="form-group">
                                <label htmlFor="categorySelect">Category</label>
                                <select
                                    id="categorySelect"
                                    value={currentFile?.category || ''}
                                    onChange={handleFileInputChange}
                                >
                                    <option value="">Select Category</option>
                                    {categories.map((category) => (
                                        <option key={category._id} value={category.name}>
                                            {category.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group">
                                <label htmlFor="filePhoto">Upload File Photo</label>
                                <div className="photo-upload-container">
                                    <div className="upload-btn">
                                        <i className="fa-solid fa-camera"></i> Choose Photo
                                        <input
                                            type="file"
                                            id="filePhoto"
                                            accept="image/*"
                                            onChange={previewPhoto}
                                        />
                                    </div>
                                    {photoPreview && (
                                        <div className="photo-preview">
                                            <img
                                                id="photoPreview"
                                                src={photoPreview}
                                                alt="Photo preview"
                                                style={{ display: 'block' }}
                                            />
                                            <button
                                                type="button"
                                                className="btn btn-danger btn-sm mt-sm remove-photo-btn"
                                                onClick={removePhoto}
                                            >
                                                <i className="fa-solid fa-trash"></i> Remove
                                            </button>
                                        </div>
                                    )}
                                    <input type="hidden" id="photoData" value={currentFile?.photoData || ''} />
                                </div>
                            </div>
                            <button className="btn">
                                <i className="fa-solid fa-save"></i> Save File
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Category Modal */}
            {showCategoryModal && (
                <div id="categoryModal" className="modal open">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h2>Manage Categories</h2>
                            <span className="close" onClick={closeCategoryModal}>&times;</span>
                        </div>
                        <form id="categoryForm" onSubmit={saveCategory}>
                            <input type="hidden" id="catId" />
                            <div className="form-group">
                                <label htmlFor="catName">Name</label>
                                <input
                                    type="text"
                                    id="catName"
                                    required
                                />
                            </div>
                            <button className="btn">
                                <i className="fa-solid fa-tag"></i> Save Category
                            </button>
                        </form>
                        <h3>Existing Categories</h3>
                        <ul id="categoryList" className="category-list">
                            {renderCategoryList()}
                        </ul>
                    </div>
                </div>
            )}

            {/* View Modal */}
            {showViewModal && viewFileData && (
                <div id="viewFileModal" className="modal open">
                    <div className="view-modal-content">
                        <div className="modal-header">
                            <h2 id="viewFileTitle">File Details</h2>
                            <span className="close" onClick={closeViewModal}>&times;</span>
                        </div>
                        <div className="file-info-grid">
                            <div className="file-info-label">Title:</div>
                            <div id="viewTitle">{viewFileData.title}</div>
                            <div className="file-info-label">Category:</div>
                            <div id="viewCategory">{viewFileData.category || 'Uncategorized'}</div>
                            <div className="file-info-label">Created At:</div>
                            <div id="viewCreatedAt">{new Date(viewFileData.createdAt).toLocaleString()}</div>
                            <div className="file-info-label">Location:</div>
                            <div id="viewLocation">{viewFileData.location}</div>
                            <div className="file-info-label">For Delivery:</div>
                            <div id="viewForDelivery">{viewFileData.forDelivery ? "Yes" : "No"}</div>
                            <div className="file-info-label">Delivery Location:</div>
                            <div id="viewDeliveryLocation">{viewFileData.deliveryLocation || 'N/A'}</div>
                            <div className="file-info-label">Due Date:</div>
                            <div id="viewDueDate">{viewFileData.dueDate ? new Date(viewFileData.dueDate).toLocaleDateString() : "N/A"}</div>
                            <div className="file-info-label">Status:</div>
                            <div id="viewStatus">{viewFileData.statusText}</div>
                        </div>
                        {viewFileData.photoData && (
                            <div className="file-photo-box" id="viewPhotoContainer">
                                <div className="photo-title">
                                    <i className="fa-solid fa-image"></i>
                                    <h3>File Photo</h3>
                                </div>
                                <img
                                    id="viewPhoto"
                                    className="view-photo"
                                    src={viewFileData.photoData}
                                    alt="File photo"
                                />
                            </div>
                        )}
                        <div className="file-description-box">
                            <div className="description-title">
                                <i className="fa-solid fa-align-left"></i>
                                <h3>Description</h3>
                            </div>
                            <div id="viewDescription">
                                {viewFileData.description || "No description provided"}
                            </div>
                        </div>
                        <div style={{ marginTop: 'var(--spacing-lg)', textAlign: 'right' }}>
                            <button className="btn btn-secondary" onClick={closeViewModal}>
                                <i className="fa-solid fa-times"></i> Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Dashboard;