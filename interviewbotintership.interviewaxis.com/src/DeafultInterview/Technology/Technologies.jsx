import React, { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { MyContext } from "../../App";
import language from "./Language"; // Import your languages data
import "./Technology.css"; // Add your CSS styles

const Technologies = () => {
  const navigate = useNavigate();
  const { selectedLanguages, setSelectedLanguages } = useContext(MyContext);
  const [searchInput, setSearchInput] = useState("");

  const filteredLanguages = language.filter((lang) =>
    lang.label.toLowerCase().includes(searchInput.toLowerCase())
  );

  const handleButtonClick = (langValue) => {
    setSelectedLanguages((prevSelectedLanguages) => {
      if (prevSelectedLanguages.includes(langValue)) {
        return prevSelectedLanguages.filter((lang) => lang !== langValue);
      } else if (prevSelectedLanguages.length < 3) {
        return [...prevSelectedLanguages, langValue];
      }
      return prevSelectedLanguages;
    });
  };

  const handleNext = () => {
    if (selectedLanguages.length > 0) {
      navigate("/Condations");
    } else {
      alert("Please select at least one technology.");
    }
  };
  return (
    <div className="technologies-page">
      <h2>Select Your Technologies</h2>
      <input
        type="search"
        placeholder="Search Technologies"
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
      />
      <div className="technology-grid">
        {filteredLanguages.map((lang) => (
          <div
            key={lang.value}
            className={`technology-item ${
              selectedLanguages.includes(lang.value) ? "active" : ""
            }`}
            onClick={() => handleButtonClick(lang.value)}
          >
            <img
              src={lang.image}
              alt={lang.label}
              className="technology-image"
            />
            <span className="technology-label">{lang.label}</span>
          </div>
        ))}
      </div>
      <button onClick={handleNext}>Next</button>
    </div>
  );
};

export default Technologies;
