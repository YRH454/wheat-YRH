import torch
import torch.nn as nn
import pandas as pd
import numpy as np
from sklearn.preprocessing import MinMaxScaler
from torch.utils.data import Dataset, DataLoader, random_split
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
import matplotlib.pyplot as plt
from itertools import product
import seaborn as sns
import math

# 设置随机种子
torch.manual_seed(42)
np.random.seed(42)

class SoilMoistureDataset(Dataset):
    def __init__(self, data, input_seq_length, output_seq_length):
        self.input_seq_length = input_seq_length
        self.output_seq_length = output_seq_length
        self.scaler = MinMaxScaler()
        
        # 提取特征和目标
        features = [
            # 所有深度的土壤湿度数据
            '10cm湿度(kg/m2)', '40cm湿度(kg/m2)', '100cm湿度(kg/m2)', '200cm湿度(kg/m2)',
            # 其他环境特征
            '10cm温度(K)', '40cm温度(K)', '100cm温度(K)', '200cm温度(K)',
            '地表温度(K)', '气温(℃)', '降水量(mm/per3-hour)', '风速(m/s)'
        ]
        
        # 数据标准化
        scaled_data = self.scaler.fit_transform(data[features])
        
        # 创建序列
        X, y = [], []
        total_length = input_seq_length + output_seq_length
        
        for i in range(len(scaled_data) - total_length + 1):
            X.append(scaled_data[i:(i + input_seq_length)])
            # 只预测10cm深度的土壤湿度
            y.append(scaled_data[(i + input_seq_length):(i + total_length), 0:1])
        
        self.X = torch.FloatTensor(np.array(X))
        self.y = torch.FloatTensor(np.array(y))
        
    def __len__(self):
        return len(self.X)
    
    def __getitem__(self, idx):
        return self.X[idx], self.y[idx]

    def inverse_transform(self, scaled_data):
        # 将预测结果转换回原始尺度
        if len(scaled_data.shape) == 2:
            dummy = np.zeros((scaled_data.shape[0], self.scaler.n_features_in_))
            dummy[:, 0:1] = scaled_data  # 只填充10cm深度的土壤湿度
        else:  # 处理单个样本
            dummy = np.zeros((1, self.scaler.n_features_in_))
            dummy[0, 0:1] = scaled_data
        
        dummy = self.scaler.inverse_transform(dummy)
        return dummy[:, 0:1]  # 只返回10cm深度的土壤湿度

class SoilMoistureLSTM(nn.Module):
    def __init__(self, input_size, hidden_size, num_layers, output_seq_length, dropout=0.2):
        super(SoilMoistureLSTM, self).__init__()
        self.hidden_size = hidden_size
        self.num_layers = num_layers
        self.output_seq_length = output_seq_length
        
        self.lstm = nn.LSTM(input_size, hidden_size, num_layers, 
                           batch_first=True, dropout=dropout)
        self.fc = nn.Linear(hidden_size, 1)  # 只输出10cm深度的土壤湿度
        
    def forward(self, x):
        batch_size = x.size(0)
        h0 = torch.zeros(self.num_layers, batch_size, self.hidden_size).to(x.device)
        c0 = torch.zeros(self.num_layers, batch_size, self.hidden_size).to(x.device)
        
        # LSTM前向传播
        lstm_out, (h_n, c_n) = self.lstm(x, (h0, c0))
        
        # 生成多步预测
        predictions = []
        current_input = x[:, -1:, :]  # 保持最后一个时间步的输入维度
        h_t = h_n
        c_t = c_n
        
        for _ in range(self.output_seq_length):
            # 使用当前隐藏状态进行预测
            output = self.fc(h_t[-1])  # 使用最后一层的隐藏状态
            predictions.append(output)
            
            # 更新输入，用于下一步预测
            new_input = current_input.clone()
            new_input[:, :, 0:1] = output.unsqueeze(1)  # 只更新10cm深度的土壤湿度值
            
            # 使用新输入更新隐藏状态
            _, (h_t, c_t) = self.lstm(new_input, (h_t, c_t))
            current_input = new_input
        
        # 将所有预测结果拼接在一起
        predictions = torch.stack(predictions, dim=1)  # [batch_size, output_seq_length, 1]
        return predictions

def calculate_metrics(true_values, predictions):
    """计算评估指标"""
    true_values = true_values.reshape(-1)
    predictions = predictions.reshape(-1)
    
    return {
        'RMSE': math.sqrt(mean_squared_error(true_values, predictions)),
        'MSE': mean_squared_error(true_values, predictions),
        'MAE': mean_absolute_error(true_values, predictions),
        'R2': r2_score(true_values, predictions)
    }

def print_metrics(metrics):
    """Print evaluation metrics"""
    print("\nModel Evaluation Metrics (10cm Soil Moisture):")
    print("-" * 50)
    print(f"RMSE: {metrics['RMSE']:.4f}")
    print(f"MSE: {metrics['MSE']:.4f}")
    print(f"MAE: {metrics['MAE']:.4f}")
    print(f"R²: {metrics['R2']:.4f}")
    print("-" * 50)

def plot_results(true_values, predictions, metrics, dataset):
    """绘制预测结果"""
    # 重塑数据
    true_values = true_values.reshape(-1)
    predictions = predictions.reshape(-1)
    
    # 创建子图
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15, 5))
    
    # 时间序列图
    ax1.plot(true_values, label='True Values', alpha=0.7)
    ax1.plot(predictions, label='Predictions', alpha=0.7)
    ax1.set_title(f'10cm Soil Moisture Time Series\n' + 
                 f'RMSE: {metrics["RMSE"]:.4f}, R²: {metrics["R2"]:.4f}')
    ax1.set_xlabel('Time Step')
    ax1.set_ylabel('Soil Moisture (kg/m²)')
    ax1.legend()
    ax1.grid(True)
    
    # 散点图
    ax2.scatter(true_values, predictions, alpha=0.5)
    ax2.plot([true_values.min(), true_values.max()],
             [true_values.min(), true_values.max()],
             'r--', alpha=0.8)
    ax2.set_title(f'10cm Soil Moisture: Predicted vs True Values\n' + 
                 f'MAE: {metrics["MAE"]:.4f}, MSE: {metrics["MSE"]:.4f}')
    ax2.set_xlabel('True Values')
    ax2.set_ylabel('Predicted Values')
    ax2.grid(True)
    
    plt.tight_layout()
    plt.savefig('prediction_results.png', dpi=300, bbox_inches='tight')
    plt.close()

def plot_training_curves(train_losses, val_losses):
    """Plot training and validation loss curves"""
    plt.figure(figsize=(10, 6))
    epochs = range(1, len(train_losses) + 1)
    
    plt.plot(epochs, train_losses, 'b-', label='Training Loss')
    plt.plot(epochs, val_losses, 'r-', label='Validation Loss')
    
    plt.title('Training and Validation Loss')
    plt.xlabel('Epoch')
    plt.ylabel('Loss')
    plt.legend()
    plt.grid(True)
    
    plt.tight_layout()
    plt.savefig('training_curves.png', dpi=300, bbox_inches='tight')
    plt.close()

def train_and_evaluate(model, train_loader, val_loader, criterion, optimizer, device, num_epochs, patience=50):
    """
    Train and evaluate the model with early stopping
    
    Args:
        patience: Number of epochs to wait for improvement before stopping
    """
    train_losses = []
    val_losses = []
    best_val_metrics = None
    best_val_loss = float('inf')
    best_model_state = None
    
    # Early stopping variables
    counter = 0
    early_stop = False
    
    for epoch in range(num_epochs):
        # Training phase
        model.train()
        train_loss = 0
        for batch_X, batch_y in train_loader:
            batch_X, batch_y = batch_X.to(device), batch_y.to(device)
            
            optimizer.zero_grad()
            outputs = model(batch_X)
            loss = criterion(outputs, batch_y)
            loss.backward()
            optimizer.step()
            
            train_loss += loss.item()
        
        # Validation phase
        model.eval()
        val_loss = 0
        val_predictions = []
        val_true_values = []
        
        with torch.no_grad():
            for batch_X, batch_y in val_loader:
                batch_X, batch_y = batch_X.to(device), batch_y.to(device)
                outputs = model(batch_X)
                val_loss += criterion(outputs, batch_y).item()
                
                val_predictions.append(outputs.cpu().numpy())
                val_true_values.append(batch_y.cpu().numpy())
        
        train_loss /= len(train_loader)
        val_loss /= len(val_loader)
        train_losses.append(train_loss)
        val_losses.append(val_loss)
        
        # Calculate validation metrics
        val_predictions = np.concatenate(val_predictions)
        val_true_values = np.concatenate(val_true_values)
        val_metrics = calculate_metrics(val_true_values, val_predictions)
        
        # Early stopping check
        if val_loss < best_val_loss:
            counter = 0
            best_val_loss = val_loss
            best_val_metrics = val_metrics
            best_model_state = model.state_dict()
        else:
            counter += 1
            
        # Print progress
        if (epoch + 1) % 10 == 0:  # 每10轮打印一次
            print(f'\nEpoch [{epoch+1}/{num_epochs}]')
            print(f'Train Loss: {train_loss:.4f}, Val Loss: {val_loss:.4f}')
            print("\nValidation Metrics:")
            print_metrics(val_metrics)
        
        # Early stopping
        if counter >= patience:
            print(f'\nEarly stopping triggered after {epoch + 1} epochs')
            early_stop = True
            break
    
    # Load best model state
    if best_model_state is not None:
        model.load_state_dict(best_model_state)
    
    if not early_stop:
        print(f'\nTraining completed for all {num_epochs} epochs')
    
    return train_losses, val_losses, best_val_metrics

def main():
    # Load data
    data = pd.read_csv('data/processed/merged_soil_data.csv')
    
    # Set parameters
    input_size = 12  # Number of features
    
    # Grid search parameters
    param_grid = {
        'input_seq_length': [24],  # Use 24 time steps as input
        'output_seq_length': [8],   # Predict next 8 time steps
        'hidden_size': [128],
        'num_layers': [2],
        'dropout': [0.2],
        'batch_size': [32],
        'learning_rate': [0.001]
    }
    
    # Initialize variables
    best_val_loss = float('inf')
    best_params = None
    best_model = None
    best_train_losses = None
    best_val_losses = None
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    
    # Training parameters
    num_epochs = 2000
    patience = 50  # 早停耐心值
    
    # Generate parameter combinations
    param_combinations = [dict(zip(param_grid.keys(), v)) for v in product(*param_grid.values())]
    
    for params in param_combinations:
        print(f"\nTrying parameter combination: {params}")
        
        # Create dataset
        dataset = SoilMoistureDataset(data, params['input_seq_length'], params['output_seq_length'])
        
        # Split dataset (8:1:1)
        total_size = len(dataset)
        train_size = int(0.8 * total_size)
        val_size = int(0.1 * total_size)
        test_size = total_size - train_size - val_size
        
        train_dataset, val_dataset, test_dataset = random_split(
            dataset, [train_size, val_size, test_size])
        
        # Create data loaders
        train_loader = DataLoader(train_dataset, batch_size=params['batch_size'], shuffle=True)
        val_loader = DataLoader(val_dataset, batch_size=params['batch_size'], shuffle=False)
        test_loader = DataLoader(test_dataset, batch_size=params['batch_size'], shuffle=False)
        
        # Initialize model
        model = SoilMoistureLSTM(
            input_size=input_size,
            hidden_size=params['hidden_size'],
            num_layers=params['num_layers'],
            output_seq_length=params['output_seq_length'],
            dropout=params['dropout']
        ).to(device)
        
        criterion = nn.MSELoss()
        optimizer = torch.optim.Adam(model.parameters(), lr=params['learning_rate'])
        
        # Train and validate with early stopping
        train_losses, val_losses, best_val_metrics = train_and_evaluate(
            model, train_loader, val_loader, criterion, optimizer, device, 
            num_epochs=num_epochs, patience=patience)
        
        final_val_loss = min(val_losses)  # 使用最佳验证损失而不是最后一个
        
        if final_val_loss < best_val_loss:
            best_val_loss = final_val_loss
            best_params = params
            best_model = model.state_dict()
            best_train_losses = train_losses
            best_val_losses = val_losses
            
            # Save best model
            torch.save({
                'model_state_dict': best_model,
                'params': best_params,
                'val_loss': best_val_loss,
                'train_losses': train_losses,
                'val_losses': val_losses
            }, 'best_model.pth')
    
    print(f"\nBest parameter combination: {best_params}")
    print(f"Best validation loss: {best_val_loss:.4f}")
    
    # Plot training curves
    plot_training_curves(best_train_losses, best_val_losses)
    
    # Evaluate on test set using best model
    best_model = SoilMoistureLSTM(
        input_size=input_size,
        hidden_size=best_params['hidden_size'],
        num_layers=best_params['num_layers'],
        output_seq_length=best_params['output_seq_length'],
        dropout=best_params['dropout']
    ).to(device)
    best_model.load_state_dict(torch.load('best_model.pth')['model_state_dict'])
    
    # Make predictions on test set
    best_model.eval()
    all_predictions = []
    all_true_values = []
    
    with torch.no_grad():
        for batch_X, batch_y in test_loader:
            batch_X, batch_y = batch_X.to(device), batch_y.to(device)
            predictions = model(batch_X)
            all_predictions.append(predictions.cpu().numpy())
            all_true_values.append(batch_y.cpu().numpy())
    
    # Convert predictions back to original scale
    all_predictions = np.concatenate(all_predictions)
    all_true_values = np.concatenate(all_true_values)
    
    # Calculate and print test metrics
    test_metrics = calculate_metrics(all_true_values, all_predictions)
    print("\nTest Set Final Results:")
    print_metrics(test_metrics)
    
    # Plot prediction results
    plot_results(all_true_values, all_predictions, test_metrics, dataset)
    
    # Save evaluation metrics to CSV
    results_df = pd.DataFrame({
        'Metric': ['RMSE', 'MSE', 'MAE', 'R²'],
        'Value': [test_metrics['RMSE'], test_metrics['MSE'], 
                 test_metrics['MAE'], test_metrics['R2']]
    })
    
    results_df.to_csv('evaluation_metrics.csv', index=False, encoding='utf-8-sig')

if __name__ == '__main__':
    main()
