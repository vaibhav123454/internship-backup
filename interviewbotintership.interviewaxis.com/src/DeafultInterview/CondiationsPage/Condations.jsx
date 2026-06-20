import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Condations.css";

const Condations = () => {
  const [isChecked, setIsChecked] = useState(false);
  const navigate = useNavigate();

  const handleCheckboxChange = (e) => {
    setIsChecked(e.target.checked);
  };

  const handleContinue = () => {
    if (isChecked) {
      navigate("/TimerScreen"); // Replace with the actual next page route
    } else {
      alert("Please agree to the terms and conditions.");
    }
  };

  return (
    <div className="conditions-page">
      <h2>Terms and Conditions</h2>
      <p>Please read and agree to the terms and conditions to continue.</p>
      <div className="checkbox-container">
        <input
          type="checkbox"
          id="agreeCheckbox"
          checked={isChecked}
          onChange={handleCheckboxChange}
        />
        <label htmlFor="agreeCheckbox">
          I agree to the terms and conditions
        </label>
      </div>
      <button onClick={handleContinue} disabled={!isChecked}>
        Continue
      </button>
    </div>
  );
};

export default Condations;
