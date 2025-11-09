const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');

class BackupSystem {
    constructor() {
        this.s3Client = new S3Client({
            region: process.env.AWS_REGION,
            credentials: {
                accessKeyId: process.env.AWS_ACCESS_KEY,
                secretAccessKey: process.env.AWS_SECRET_KEY
            }
        });
    }

    async createDatabaseBackup() {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupFile = `backup-${timestamp}.gz`;
        const backupPath = path.join(__dirname, 'temp', backupFile);

        return new Promise((resolve, reject) => {
            // MongoDB backup command
            const command = `mongodump --uri="${process.env.MONGODB_URI}" --archive=${backupPath} --gzip`;
            
            exec(command, async (error, stdout, stderr) => {
                if (error) {
                    console.error('Backup failed:', error);
                    reject(error);
                    return;
                }

                try {
                    // Upload to cloud storage
                    await this.uploadToCloud(backupPath, backupFile);
                    
                    // Clean up local file
                    fs.unlinkSync(backupPath);
                    
                    console.log(`Backup completed: ${backupFile}`);
                    resolve(backupFile);
                } catch (uploadError) {
                    reject(uploadError);
                }
            });
        });
    }

    async uploadToCloud(filePath, fileName) {
        const fileContent = fs.readFileSync(filePath);
        
        const command = new PutObjectCommand({
            Bucket: process.env.BACKUP_BUCKET,
            Key: `database-backups/${fileName}`,
            Body: fileContent
        });

        await this.s3Client.send(command);
    }

    async restoreDatabase(backupFile) {
        return new Promise((resolve, reject) => {
            const backupPath = path.join(__dirname, 'temp', backupFile);
            const command = `mongorestore --uri="${process.env.MONGODB_URI}" --archive=${backupPath} --gzip --drop`;
            
            exec(command, (error, stdout, stderr) => {
                if (error) {
                    console.error('Restore failed:', error);
                    reject(error);
                    return;
                }
                
                console.log(`Database restored from: ${backupFile}`);
                resolve();
            });
        });
    }
}

// Automated backup every 6 hours
if (require.main === module) {
    const backupSystem = new BackupSystem();
    
    setInterval(() => {
        backupSystem.createDatabaseBackup().catch(console.error);
    }, 6 * 60 * 60 * 1000); // 6 hours
    
    // Immediate backup on start
    backupSystem.createDatabaseBackup().catch(console.error);
}

module.exports = BackupSystem;